package com.localworker.backend.payment;

import com.localworker.backend.model.*;
import com.localworker.backend.repository.*;
import com.localworker.backend.service.ProviderOrderPreparationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProviderOrderPreparationServiceTest {
    private final BookingRepository bookings = mock(BookingRepository.class);
    private final PaymentRepository payments = mock(PaymentRepository.class);
    private final GatewayOrderRepository orders = mock(GatewayOrderRepository.class);
    private final ProviderOrderPreparationService service = new ProviderOrderPreparationService(bookings, payments, orders, new GatewayPaymentValidator());
    private final Booking booking = new Booking();
    private final UsernamePasswordAuthenticationToken customer = auth("customer@example.test", "ROLE_CUSTOMER");
    private static UsernamePasswordAuthenticationToken auth(String name, String role) {
        return new UsernamePasswordAuthenticationToken(name, null, List.of(new SimpleGrantedAuthority(role)));
    }
    @BeforeEach void setup() {
        User user = new User(); user.setEmail("customer@example.test");
        booking.setCustomer(user); booking.setStatus(BookingStatus.COMPLETED);
        booking.setBillingStatus(BillingStatus.APPROVED); booking.setVisitingCharge(new BigDecimal("125.50"));
        when(bookings.findForUpdate(1L)).thenReturn(Optional.of(booking));
        when(payments.findById(1L)).thenReturn(Optional.empty());
        when(orders.findByBookingIdOrderByCreatedAtDesc(1L)).thenReturn(List.of());
    }
    @Test void preparesServerAmountWithoutWrites() {
        var result = service.prepare(1L, customer);
        assertEquals(12550L, result.amountInPaise()); assertEquals("INR", result.currency());
        verify(orders).findByBookingIdOrderByCreatedAtDesc(1L); verifyNoMoreInteractions(orders);
    }
    @Test void rejectsOtherCustomer() { assertEquals(403, assertThrows(ResponseStatusException.class, () -> service.prepare(1L, auth("other@example.test", "ROLE_CUSTOMER"))).getStatusCode().value()); }
    @Test void rejectsWorker() { assertEquals(403, assertThrows(ResponseStatusException.class, () -> service.prepare(1L, auth("customer@example.test", "ROLE_WORKER"))).getStatusCode().value()); }
    @Test void rejectsUnapprovedInvoice() { booking.setBillingStatus(BillingStatus.DRAFT); assertEquals(409, assertThrows(ResponseStatusException.class, () -> service.prepare(1L, customer)).getStatusCode().value()); }
    @Test void rejectsPendingPayment() { Payment p = new Payment(); p.status = "PENDING"; when(payments.findById(1L)).thenReturn(Optional.of(p)); assertEquals(409, assertThrows(ResponseStatusException.class, () -> service.prepare(1L, customer)).getStatusCode().value()); }
    @Test void rejectsExistingProviderOrder() { GatewayOrder order = new GatewayOrder(); order.status = "CREATED"; when(orders.findByBookingIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(order)); assertEquals(409, assertThrows(ResponseStatusException.class, () -> service.prepare(1L, customer)).getStatusCode().value()); }
    @Test void rejectsFractionalPaise() { booking.setVisitingCharge(new BigDecimal("1.001")); assertEquals(400, assertThrows(ResponseStatusException.class, () -> service.prepare(1L, customer)).getStatusCode().value()); }
}
