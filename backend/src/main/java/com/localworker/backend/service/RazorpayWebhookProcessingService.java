package com.localworker.backend.service;

import com.localworker.backend.config.RazorpayConfig;
import com.localworker.backend.model.*;
import com.localworker.backend.payment.GatewayPaymentValidator;
import com.localworker.backend.payment.GatewayReconciliationValidator;
import com.localworker.backend.repository.*;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

@Service
public class RazorpayWebhookProcessingService {

    private final RazorpayConfig config;
    private final RazorpayWebhookVerificationService verification;
    private final GatewayOrderRepository orders;
    private final GatewayWebhookEventRepository events;
    private final BookingRepository bookings;
    private final PaymentRepository payments;
    private final PaymentAttemptRepository attempts;
    private final GatewayReconciliationValidator reconciliationValidator;
    private final GatewayPaymentValidator paymentValidator;
    private final EntityManager entityManager;

    public RazorpayWebhookProcessingService(
            RazorpayConfig config,
            RazorpayWebhookVerificationService verification,
            GatewayOrderRepository orders,
            GatewayWebhookEventRepository events,
            BookingRepository bookings,
            PaymentRepository payments,
            PaymentAttemptRepository attempts,
            GatewayReconciliationValidator reconciliationValidator,
            GatewayPaymentValidator paymentValidator,
            EntityManager entityManager
    ) {
        this.config = config;
        this.verification = verification;
        this.orders = orders;
        this.events = events;
        this.bookings = bookings;
        this.payments = payments;
        this.attempts = attempts;
        this.reconciliationValidator = reconciliationValidator;
        this.paymentValidator = paymentValidator;
        this.entityManager = entityManager;
    }

    public record ProcessingResult(boolean accepted, String status, String message) {}

    @Transactional
    public ProcessingResult process(String rawBody, String signature, String eventId) {
        if (!config.hasWebhookSecret()) {
            return result(false, "DISABLED", "Razorpay webhook secret is not configured");
        }
        if (eventId == null || eventId.isBlank() || eventId.length() > 150) {
            return result(false, "REJECTED", "Missing or invalid Razorpay event ID");
        }

        // Verify the unmodified request body before trusting its contents.
        var verified = verification.verify(rawBody, signature, config.getWebhookSecret());
        if (!verified.verified()) {
            return result(false, "REJECTED", verified.message());
        }

        // Razorpay event ID is the idempotency key for webhook delivery.
        if (events.existsById(eventId)) {
            return result(true, "DUPLICATE", "Event already processed");
        }

        var event = verified.event();
        if (!"payment.captured".equals(event.event())
                && !"payment.failed".equals(event.event())) {
            saveEvent(eventId, event.event(), "IGNORED");
            return result(true, "IGNORED", "Unsupported event acknowledged");
        }

        GatewayPaymentValidator.PaymentDetails details = event.payment();
        if (details == null) {
            return result(false, "REJECTED", "Payment details are missing");
        }

        GatewayOrder order = orders.findByProviderOrderId(details.orderId()).orElse(null);
        if (order == null) {
            return result(false, "REJECTED", "Gateway order not found");
        }
        if (!"RAZORPAY".equals(order.provider) || !"TEST".equals(order.mode)) {
            return result(false, "REJECTED", "Only configured Razorpay Test orders are supported");
        }

        // Serialize payment changes for the booking and reload the order state.
        Booking booking = bookings.findForUpdate(order.bookingId).orElse(null);
        if (booking == null) {
            return result(false, "REJECTED", "Booking not found");
        }
        entityManager.refresh(order);

        if (booking.getStatus() != BookingStatus.COMPLETED
                || booking.getBillingStatus() != BillingStatus.APPROVED) {
            return result(false, "REJECTED", "Booking is not eligible for payment");
        }

        BigDecimal invoiceAmount;
        try {
            invoiceAmount = calculateInvoiceAmount(booking);
        } catch (IllegalArgumentException exception) {
            return result(false, "REJECTED", exception.getMessage());
        }

        if (order.amount == null || order.amount.compareTo(invoiceAmount) != 0
                || !basicDetailsMatch(order, details)) {
            return result(false, "REJECTED", "Payment does not match the approved invoice and gateway order");
        }

        if ("payment.failed".equals(event.event())) {
            return processFailed(eventId, event.event(), order, details);
        }

        var validation = reconciliationValidator.validate(order, details);
        if (!validation.valid() && !isAlreadyCaptured(order, details, invoiceAmount)) {
            return result(false, "REJECTED", validation.message());
        }

        Payment existing = payments.findById(order.bookingId).orElse(null);
        if (existing != null && "PAID".equals(existing.status)) {
            if (!"RAZORPAY".equals(existing.method) || existing.amount == null
                    || existing.amount.compareTo(invoiceAmount) != 0
                    || !order.reference.equals(existing.reference)) {
                return result(false, "REJECTED", "A different payment is already recorded");
            }
        } else {
            if (existing != null && !"RAZORPAY".equals(existing.method)) {
                return result(false, "REJECTED", "A non-Razorpay payment already exists");
            }
            if (existing != null) {
                attempts.save(PaymentAttempt.snapshot(existing));
            }
            Payment paid = existing == null ? new Payment() : existing;
            paid.bookingId = order.bookingId;
            paid.amount = invoiceAmount;
            paid.method = "RAZORPAY";
            paid.status = "PAID";
            paid.reference = order.reference;
            paid.updatedAt = Instant.now();
            payments.save(paid);
        }

        order.providerPaymentId = details.paymentId();
        order.status = "CAPTURED";
        orders.save(order);
        saveEvent(eventId, event.event(), "PROCESSED");
        return result(true, "PROCESSED", "Captured payment reconciled");
    }

    private ProcessingResult processFailed(
            String eventId, String eventType, GatewayOrder order,
            GatewayPaymentValidator.PaymentDetails details
    ) {
        if (!"failed".equals(details.status())) {
            return result(false, "REJECTED", "Failed event does not contain a failed payment");
        }

        Payment existing = payments.findById(order.bookingId).orElse(null);
        if (existing != null && "PAID".equals(existing.status)) {
            saveEvent(eventId, eventType, "IGNORED_ALREADY_PAID");
            return result(true, "IGNORED", "Booking is already paid");
        }
        if (existing != null && !"RAZORPAY".equals(existing.method)) {
            return result(false, "REJECTED", "A non-Razorpay payment already exists");
        }

        Payment failed = existing == null ? new Payment() : existing;
        failed.bookingId = order.bookingId;
        failed.amount = order.amount;
        failed.method = "RAZORPAY";
        failed.status = "FAILED";
        failed.reference = order.reference;
        failed.updatedAt = Instant.now();
        payments.save(failed);

        // Do not fail the gateway order: Razorpay can deliver payment.failed
        // and subsequently payment.captured after a customer retry.
        saveEvent(eventId, eventType, "PROCESSED");
        return result(true, "PROCESSED", "Failed payment attempt recorded");
    }

    private boolean basicDetailsMatch(
            GatewayOrder order, GatewayPaymentValidator.PaymentDetails payment
    ) {
        if (payment.paymentId() == null || payment.paymentId().isBlank()
                || !order.providerOrderId.equals(payment.orderId())
                || order.amount == null || !order.currency.equals(payment.currency())) {
            return false;
        }
        try {
            return paymentValidator.toPaise(order.amount) == payment.amountInPaise();
        } catch (RuntimeException exception) {
            return false;
        }
    }

    private boolean isAlreadyCaptured(
            GatewayOrder order, GatewayPaymentValidator.PaymentDetails details,
            BigDecimal invoiceAmount
    ) {
        if (!"CAPTURED".equals(order.status)
                || !details.paymentId().equals(order.providerPaymentId)
                || !"captured".equals(details.status())) {
            return false;
        }
        Payment existing = payments.findById(order.bookingId).orElse(null);
        return existing != null && "PAID".equals(existing.status)
                && "RAZORPAY".equals(existing.method)
                && existing.amount != null
                && existing.amount.compareTo(invoiceAmount) == 0
                && order.reference.equals(existing.reference);
    }

    private BigDecimal calculateInvoiceAmount(Booking booking) {
        BigDecimal total = booking.getVisitingCharge() == null
                ? BigDecimal.ZERO : booking.getVisitingCharge();
        if (total.signum() < 0 || booking.getCharges() == null) {
            throw new IllegalArgumentException("Invalid invoice amount");
        }
        for (BookingCharge charge : booking.getCharges()) {
            if (charge == null || charge.getAmount() == null || charge.getAmount().signum() < 0) {
                throw new IllegalArgumentException("Invalid invoice charge");
            }
            total = total.add(charge.getAmount());
        }
        try {
            total = total.setScale(2, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException exception) {
            throw new IllegalArgumentException("Invalid invoice precision");
        }
        if (total.signum() <= 0 || total.precision() > 14) {
            throw new IllegalArgumentException("Invalid invoice amount");
        }
        return total;
    }

    private void saveEvent(String eventId, String eventType, String status) {
        GatewayWebhookEvent record = new GatewayWebhookEvent();
        record.eventId = eventId;
        record.provider = "RAZORPAY";
        record.eventType = eventType;
        record.status = status;
        events.saveAndFlush(record);
    }

    private ProcessingResult result(boolean accepted, String status, String message) {
        return new ProcessingResult(accepted, status, message);
    }
}
