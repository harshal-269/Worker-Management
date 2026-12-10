package com.localworker.backend.service;

import com.localworker.backend.model.GatewayOrder;
import com.localworker.backend.model.GatewayWebhookEvent;
import com.localworker.backend.payment.GatewayReconciliationValidator;
import com.localworker.backend.repository.BookingRepository;
import com.localworker.backend.repository.GatewayOrderRepository;
import com.localworker.backend.repository.GatewayWebhookEventRepository;

import jakarta.persistence.EntityManager;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GatewayEventProcessingService {

    private final GatewayOrderRepository orders;
    private final GatewayWebhookEventRepository events;
    private final BookingRepository bookings;
    private final EntityManager entityManager;
    private final RazorpayWebhookVerificationService verification;
    private final GatewayReconciliationValidator validator;

    public GatewayEventProcessingService(
            GatewayOrderRepository orders,
            GatewayWebhookEventRepository events,
            BookingRepository bookings,
            EntityManager entityManager,
            RazorpayWebhookVerificationService verification,
            GatewayReconciliationValidator validator
    ) {
        this.orders = orders;
        this.events = events;
        this.bookings = bookings;
        this.entityManager = entityManager;
        this.verification = verification;
        this.validator = validator;
    }

    public record ProcessingResult(
            boolean accepted,
            String status,
            String message
    ) {}

    @Transactional
    public ProcessingResult processOffline(
            String rawBody,
            String signature,
            String testSecret
    ) {

        var verified = verification.verify(
                rawBody,
                signature,
                testSecret
        );

        if (!verified.verified()) {
            return result(
                    false,
                    "REJECTED",
                    verified.message()
            );
        }

        var event = verified.event();

        if (!"payment.captured".equals(event.event())
                || event.payment() == null) {

            return result(
                    true,
                    "IGNORED",
                    "Unsupported event"
            );
        }

        var payment = event.payment();

        GatewayOrder order = orders
                .findByProviderOrderId(payment.orderId())
                .orElse(null);

        if (order == null) {
            return result(
                    false,
                    "REJECTED",
                    "Order not found"
            );
        }

        if (bookings.findForUpdate(order.bookingId).isEmpty()) {
            return result(
                    false,
                    "REJECTED",
                    "Booking not found"
            );
        }

        entityManager.refresh(order);

        var validation = validator.validate(
                order,
                payment
        );

        if (!validation.valid()) {
            return result(
                    false,
                    "REJECTED",
                    validation.message()
            );
        }

        String eventId =
                "offline:capture:" + payment.paymentId();

        if (events.existsById(eventId)) {

            return result(
                    true,
                    "DUPLICATE",
                    "Event already processed"
            );
        }

        GatewayWebhookEvent record =
                new GatewayWebhookEvent();

        record.eventId = eventId;
        record.provider = "RAZORPAY";
        record.eventType = event.event();
        record.status = "OFFLINE_VERIFIED";

        events.saveAndFlush(record);

        return result(
                true,
                "OFFLINE_VERIFIED",
                "Test event verified and recorded"
        );
    }

    private ProcessingResult result(
            boolean accepted,
            String status,
            String message
    ) {
        return new ProcessingResult(
                accepted,
                status,
                message
        );
    }
}