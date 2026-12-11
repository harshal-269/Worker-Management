package com.localworker.backend.payment;

import com.localworker.backend.model.*;
import com.localworker.backend.repository.*;
import com.localworker.backend.service.PaymentService;
import org.junit.jupiter.api.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PaymentIntegrityTest {
    BookingRepository bookings = mock(BookingRepository.class);
    PaymentRepository payments = mock(PaymentRepository.class);
    PaymentAttemptRepository attempts = mock(PaymentAttemptRepository.class);
    GatewayOrderRepository orders = mock(GatewayOrderRepository.class);
    PaymentService service = new PaymentService(bookings, payments, attempts, orders);
    Booking booking = new Booking();
    Payment pending = new Payment();
    private final UsernamePasswordAuthenticationToken owner = new UsernamePasswordAuthenticationToken("owner@example.invalid", "unused", List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
    @BeforeEach void setup() {
        User user = new User(); user.setEmail("owner@example.invalid");
        booking.setCustomer(user); booking.setStatus(BookingStatus.COMPLETED);
        booking.setBillingStatus(BillingStatus.APPROVED); booking.setVisitingCharge(new BigDecimal("200.00"));
        booking.setCharges(new ArrayList<>());
        pending.bookingId = 1L; pending.amount = new BigDecimal("200.00"); pending.method = "DEMO_UPI"; pending.status = "PENDING"; pending.reference = "test-ref";
        when(bookings.findForUpdate(1L)).thenReturn(Optional.of(booking));
        when(payments.findById(1L)).thenReturn(Optional.of(pending));
        when(payments.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));
    }
    Payment action(String action) { return service.change(1L, new PaymentService.Action(action, "test-ref"), owner); }
    void conflict(String action) { assertEquals(409, assertThrows(ResponseStatusException.class, () -> action(action)).getStatusCode().value()); verify(payments, never()).save(any(Payment.class)); }
    @Test void changedInvoiceBlocksReuse() { booking.setVisitingCharge(new BigDecimal("201")); conflict("START_DEMO"); }
    @Test void changedInvoiceBlocksSuccess() { booking.setVisitingCharge(new BigDecimal("201")); conflict("DEMO_SUCCESS"); assertEquals("PENDING", pending.status); }
    @Test void unchangedInvoiceAllowsSuccess() { assertEquals("PAID", action("DEMO_SUCCESS").status); }
    @Test void changedInvoiceAllowsCancellation() { booking.setVisitingCharge(new BigDecimal("201")); assertEquals("CANCELLED", action("CANCEL").status); }
    @Test void invalidNewAmountDoesNotArchive() { pending.status = "FAILED"; booking.setVisitingCharge(new BigDecimal("1.001")); conflict("START_DEMO"); verifyNoInteractions(attempts); }
    @Test void oversizedAmountDoesNotArchive() { pending.status = "FAILED"; booking.setVisitingCharge(new BigDecimal("1000000000000.00")); conflict("START_DEMO"); verifyNoInteractions(attempts); }
}
