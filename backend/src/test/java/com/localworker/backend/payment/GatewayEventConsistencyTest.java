package com.localworker.backend.payment;

import com.localworker.backend.model.Booking;
import com.localworker.backend.model.GatewayOrder;
import com.localworker.backend.model.GatewayWebhookEvent;
import com.localworker.backend.repository.*;
import com.localworker.backend.service.*;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import org.mockito.ArgumentCaptor;

class GatewayEventConsistencyTest {
    private final GatewayOrderRepository orders = mock(GatewayOrderRepository.class);
    private final GatewayWebhookEventRepository events = mock(GatewayWebhookEventRepository.class);
    private final BookingRepository bookings = mock(BookingRepository.class);
    private final EntityManager em = mock(EntityManager.class);
    private final RazorpayWebhookVerificationService verification = mock(RazorpayWebhookVerificationService.class);
    private final GatewayEventProcessingService service = new GatewayEventProcessingService(
        orders, events, bookings, em, verification,
        new GatewayReconciliationValidator(new GatewayPaymentValidator()));
    private final GatewayOrder order = new GatewayOrder();

    @BeforeEach
    void setup() {
        order.bookingId = 1L;
        order.providerOrderId = "order_test";
        order.amount = new BigDecimal("100.00");
        order.status = "CREATED";
        when(orders.findByProviderOrderId("order_test")).thenReturn(Optional.of(order));
        when(bookings.findForUpdate(1L)).thenReturn(Optional.of(mock(Booking.class)));
        event("payment.captured", 10000);
    }

    private void event(String type, long amount) {
        var payment = new GatewayPaymentValidator.PaymentDetails("order_test", "pay_test", amount, "INR", "captured");
        when(verification.verify("fixture", "signature", "secret")).thenReturn(
            new RazorpayWebhookVerificationService.Result(true, "fixture", new RazorpayWebhookParser.WebhookEvent(type, payment)));
    }

    private GatewayEventProcessingService.ProcessingResult process() {
        return service.processOffline("fixture", "signature", "secret");
    }

    @Test void recordsOfflineEventWithoutChangingOrder() {
        assertEquals("OFFLINE_VERIFIED", process().status());
        var record = ArgumentCaptor.forClass(GatewayWebhookEvent.class);
        verify(events).saveAndFlush(record.capture());
        assertEquals("offline:capture:pay_test", record.getValue().eventId);
        assertEquals("OFFLINE_VERIFIED", record.getValue().status);
        assertEquals("CREATED", order.status);
        assertNull(order.providerPaymentId);
        verify(orders, never()).save(any());
    }

    @Test void duplicateDoesNotWriteAgain() {
        when(events.existsById("offline:capture:pay_test")).thenReturn(true);
        assertEquals("DUPLICATE", process().status());
        verify(events, never()).saveAndFlush(any());
    }

    @Test void wrongAmountRejected() {
        event("payment.captured", 9999);
        assertFalse(process().accepted());
        verifyNoInteractions(events);
    }

    @Test void missingBookingRejected() {
        when(bookings.findForUpdate(1L)).thenReturn(Optional.empty());
        assertFalse(process().accepted());
        verifyNoInteractions(events, em);
    }

    @Test void missingOrderRejected() {
        when(orders.findByProviderOrderId("order_test")).thenReturn(Optional.empty());
        assertFalse(process().accepted());
        verifyNoInteractions(events, bookings, em);
    }

    @Test void unsupportedEventIgnored() {
        event("payment.failed", 10000);
        assertEquals("IGNORED", process().status());
        verifyNoInteractions(orders, events, bookings, em);
    }
}
