package com.localworker.backend.payment;

import com.localworker.backend.model.*;
import com.localworker.backend.repository.*;
import com.localworker.backend.service.SandboxOrderService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class SandboxWorkflowTest {
    BookingRepository bookings;
    GatewayOrderRepository orders;
    PaymentRepository payments;
    EntityManager em;
    SandboxOrderService service;
    Booking booking;
    Authentication owner;
    Map<String,GatewayOrder> stored;
    @BeforeEach void setup() {
        bookings=mock(BookingRepository.class); orders=mock(GatewayOrderRepository.class);
        payments=mock(PaymentRepository.class); em=mock(EntityManager.class);
        service=new SandboxOrderService(bookings,orders,payments,em);
        User user=new User(); user.setEmail("owner@example.invalid");
        booking=new Booking(); booking.setId(1L); booking.setCustomer(user);
        booking.setStatus(BookingStatus.COMPLETED); booking.setBillingStatus(BillingStatus.APPROVED);
        booking.setVisitingCharge(new BigDecimal("200.00"));
        owner=auth("owner@example.invalid","ROLE_CUSTOMER"); stored=new HashMap<>();
        when(bookings.findForUpdate(1L)).thenReturn(Optional.of(booking));
        when(payments.findById(1L)).thenReturn(Optional.empty());
        when(orders.save(any(GatewayOrder.class))).thenAnswer(i->{GatewayOrder o=i.getArgument(0);stored.put(o.reference,o);return o;});
        when(orders.findByReference(anyString())).thenAnswer(i->Optional.ofNullable(stored.get(i.getArgument(0))));
        when(orders.findFirstByBookingIdAndModeAndStatusOrderByCreatedAtDesc(1L,"SANDBOX","CREATED"))
            .thenAnswer(i->stored.values().stream().filter(o->"CREATED".equals(o.status)).findFirst());
    }
    Authentication auth(String email,String role){return new UsernamePasswordAuthenticationToken(email,"unused",List.of(new SimpleGrantedAuthority(role)));}
    void rejects(int status,Runnable action){assertEquals(status,assertThrows(ResponseStatusException.class,action::run).getStatusCode().value());}
    @Test void createAndReuse(){GatewayOrder o=service.createOrder(1L,owner);assertEquals(new BigDecimal("200.00"),o.amount);assertEquals("SANDBOX",o.mode);assertSame(o,service.createOrder(1L,owner));assertEquals(1,stored.size());}
    @Test void failAndRetry(){GatewayOrder o=service.createOrder(1L,owner);assertEquals("FAILED",service.updateStatus(o.reference,"FAIL",owner).status);assertNotEquals(o.reference,service.createOrder(1L,owner).reference);}
    @Test void cancelAndRetry(){GatewayOrder o=service.createOrder(1L,owner);assertEquals("CANCELLED",service.updateStatus(o.reference,"CANCEL",owner).status);assertNotEquals(o.reference,service.createOrder(1L,owner).reference);}
    @Test void successIsNotSettlement(){GatewayOrder o=service.createOrder(1L,owner);assertEquals("SIMULATED_SUCCESS",service.updateStatus(o.reference,"SUCCESS",owner).status);verify(payments,never()).save(any(Payment.class));rejects(409,()->service.updateStatus(o.reference,"SUCCESS",owner));}
    @Test void wrongCustomerCannotCreate(){rejects(403,()->service.createOrder(1L,auth("other@example.invalid","ROLE_CUSTOMER")));assertTrue(stored.isEmpty());}
    @Test void workerCannotCreate(){rejects(403,()->service.createOrder(1L,auth("owner@example.invalid","ROLE_WORKER")));}
    @Test void wrongCustomerCannotUpdate(){GatewayOrder o=service.createOrder(1L,owner);rejects(403,()->service.updateStatus(o.reference,"CANCEL",auth("other@example.invalid","ROLE_CUSTOMER")));assertEquals("CREATED",o.status);}
    @Test void changedInvoiceBlocksSuccessAndReuse(){GatewayOrder o=service.createOrder(1L,owner);booking.setVisitingCharge(new BigDecimal("300.00"));rejects(409,()->service.createOrder(1L,owner));rejects(409,()->service.updateStatus(o.reference,"SUCCESS",owner));assertEquals("CANCELLED",service.updateStatus(o.reference,"CANCEL",owner).status);}
    @Test void unapprovedInvoiceBlocksSuccess(){GatewayOrder o=service.createOrder(1L,owner);booking.setBillingStatus(BillingStatus.DRAFT);rejects(409,()->service.updateStatus(o.reference,"SUCCESS",owner));}
    @Test void pendingPaymentBlocksCreation(){Payment p=new Payment();p.status="PENDING";when(payments.findById(1L)).thenReturn(Optional.of(p));rejects(409,()->service.createOrder(1L,owner));}
    @Test void paidPaymentBlocksSuccess(){GatewayOrder o=service.createOrder(1L,owner);Payment p=new Payment();p.status="PAID";when(payments.findById(1L)).thenReturn(Optional.of(p));rejects(409,()->service.updateStatus(o.reference,"SUCCESS",owner));}
    @Test void invalidActionLeavesOrderOpen(){GatewayOrder o=service.createOrder(1L,owner);rejects(400,()->service.updateStatus(o.reference,"INVALID",owner));assertEquals("CREATED",o.status);}
    @Test void sandboxReferenceFitsProviderFormat(){assertEquals(40,service.createOrder(1L,owner).reference.length());}
    @Test void fractionalPaiseRejected(){booking.setVisitingCharge(new BigDecimal("100.001"));rejects(400,()->service.createOrder(1L,owner));assertTrue(stored.isEmpty());}
}
