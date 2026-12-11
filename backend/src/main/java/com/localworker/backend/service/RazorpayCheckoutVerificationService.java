
package com.localworker.backend.service;

import com.localworker.backend.config.RazorpayConfig;
import com.localworker.backend.dto.RazorpayPaymentVerificationRequest;
import com.localworker.backend.model.*;
import com.localworker.backend.payment.PaymentGateway;
import com.localworker.backend.payment.GatewayPaymentValidator;
import com.localworker.backend.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Map;

@Service
public class RazorpayCheckoutVerificationService {

    private final BookingRepository bookings;
    private final GatewayOrderRepository gatewayOrders;
    private final PaymentRepository payments;
    private final PaymentAttemptRepository attempts;
    private final PaymentGateway paymentGateway;
    private final RazorpayConfig razorpayConfig;
    private final RazorpayVerificationService signatureVerifier;

    public RazorpayCheckoutVerificationService(
            BookingRepository bookings,
            GatewayOrderRepository gatewayOrders,
            PaymentRepository payments,
            PaymentAttemptRepository attempts,
            PaymentGateway paymentGateway,
            RazorpayConfig razorpayConfig,
            RazorpayVerificationService signatureVerifier
    ) {
        this.bookings = bookings;
        this.gatewayOrders = gatewayOrders;
        this.payments = payments;
        this.attempts = attempts;
        this.paymentGateway = paymentGateway;
        this.razorpayConfig = razorpayConfig;
        this.signatureVerifier = signatureVerifier;
    }

    @Transactional
    public Map<String, Object> verify(
            Long bookingId,
            RazorpayPaymentVerificationRequest request,
            Authentication authentication
    ) {

        // 1. Validate authentication.
        if (authentication == null ||
                !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED
            );
        }

        boolean isCustomer = authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        "ROLE_CUSTOMER".equals(authority.getAuthority())
                );

        if (!isCustomer) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN
            );
        }

        if (request == null ||
                request.razorpayOrderId() == null ||
                request.razorpayPaymentId() == null ||
                request.razorpaySignature() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment verification details are missing"
            );
        }

        // 2. Lock booking to prevent concurrent payment processing.
        Booking booking = bookings.findForUpdate(bookingId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Booking not found"
                        )
                );

        // 3. Verify booking ownership.
        if (!booking.getCustomer().getEmail()
                .equalsIgnoreCase(authentication.getName())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN
            );
        }

        // 4. Verify booking and invoice status.
        if (booking.getStatus() != BookingStatus.COMPLETED ||
                booking.getBillingStatus() != BillingStatus.APPROVED) {
            throw conflict("Invoice is not approved");
        }

        // 5. Find the exact order created by our backend.
        GatewayOrder gatewayOrder = gatewayOrders
                .findByProviderOrderId(request.razorpayOrderId())
                .orElseThrow(() ->
                        conflict("Gateway order not found")
                );

        if (!bookingId.equals(gatewayOrder.bookingId) ||
                !"RAZORPAY".equals(gatewayOrder.provider) ||
                !"TEST".equals(gatewayOrder.mode)) {
            throw conflict("Gateway order does not match booking");
        }

        // 6. Handle an already completed verification safely.
        if ("CAPTURED".equals(gatewayOrder.status)) {

            if (!request.razorpayPaymentId()
                    .equals(gatewayOrder.providerPaymentId)) {
                throw conflict("Order already captured with another payment");
            }

            Payment existing = payments.findById(bookingId)
                    .orElseThrow(() ->
                            conflict("Captured payment record is missing")
                    );

            return Map.of(
                    "verified", true,
                    "message", "Payment already verified",
                    "payment", existing
            );
        }

        if (!"CREATED".equals(gatewayOrder.status)) {
            throw conflict("Gateway order is not available for verification");
        }

        // 7. Recalculate invoice amount from the database.
        BigDecimal amount = calculateInvoiceAmount(booking);

        if (gatewayOrder.amount == null ||
                gatewayOrder.amount.compareTo(amount) != 0) {
            throw conflict("Invoice amount does not match gateway order");
        }

        // 8. Fetch payment directly from Razorpay.
        GatewayPaymentValidator.PaymentDetails paymentDetails;

        try {
            paymentDetails = paymentGateway.fetchPayment(
                    request.razorpayPaymentId()
            );
        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to fetch payment from Razorpay"
            );
        }

        // 9. Verify signature and provider payment details.
        RazorpayVerificationService.VerificationResult result =
                signatureVerifier.verify(
                        gatewayOrder.providerOrderId,
                        amount,
                        gatewayOrder.currency,
                        request.razorpaySignature(),
                        razorpayConfig.getKeySecret(),
                        paymentDetails
                );

        if (!result.verified()) {
            throw conflict(result.message());
        }

        // 10. Protect against an existing payment.
        Payment existing = payments.findById(bookingId)
                .orElse(null);

        if (existing != null) {

            if ("PAID".equals(existing.status)) {
                throw conflict("Booking already has a completed payment");
            }

            if ("PENDING".equals(existing.status)) {
                throw conflict("Another payment is already pending");
            }

            // Preserve previous failed/cancelled payment history.
            attempts.save(PaymentAttempt.snapshot(existing));
        }

        // 11. Create the verified payment record.
        Payment newPayment = new Payment();

        newPayment.bookingId = bookingId;
        newPayment.amount = amount;
        newPayment.method = "RAZORPAY";
        newPayment.status = "PAID";
        newPayment.reference = gatewayOrder.reference;
        newPayment.updatedAt = Instant.now();

        Payment savedPayment = payments.save(newPayment);

        // 12. Update gateway order.
        gatewayOrder.providerPaymentId =
                paymentDetails.paymentId();

        gatewayOrder.status = "CAPTURED";

        gatewayOrders.save(gatewayOrder);

        return Map.of(
                "verified", true,
                "message", "Payment verified successfully",
                "payment", savedPayment
        );
    }

    private BigDecimal calculateInvoiceAmount(Booking booking) {

        BigDecimal total = booking.getVisitingCharge() == null
                ? BigDecimal.ZERO
                : booking.getVisitingCharge();

        if (total.signum() < 0 || booking.getCharges() == null) {
            throw conflict("Invalid invoice amount");
        }

        for (BookingCharge charge : booking.getCharges()) {

            if (charge == null ||
                    charge.getAmount() == null ||
                    charge.getAmount().signum() < 0) {
                throw conflict("Invalid booking charge");
            }

            total = total.add(charge.getAmount());
        }

        try {
            total = total.setScale(2, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException exception) {
            throw conflict("Invalid invoice precision");
        }

        if (total.signum() <= 0 || total.precision() > 14) {
            throw conflict("Invalid invoice amount");
        }

        return total;
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(
                HttpStatus.CONFLICT,
                message
        );
    }
}
