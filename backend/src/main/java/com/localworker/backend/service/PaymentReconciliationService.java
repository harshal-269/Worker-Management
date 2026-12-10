package com.localworker.backend.service;

import com.localworker.backend.model.*;
import com.localworker.backend.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.*;

@Service
public class PaymentReconciliationService {

    private final BookingRepository bookings;
    private final PaymentRepository payments;
    private final GatewayOrderRepository orders;
    private final PaymentService paymentService;

    public PaymentReconciliationService(
            BookingRepository bookings,
            PaymentRepository payments,
            GatewayOrderRepository orders,
            PaymentService paymentService
    ) {
        this.bookings = bookings;
        this.payments = payments;
        this.orders = orders;
        this.paymentService = paymentService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> reconcile(
            Long bookingId,
            Authentication authentication
    ) {

        if (authentication == null ||
                !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED
            );
        }

        // Reuse existing ownership and role validation.
        paymentService.get(bookingId, authentication);

        Booking booking = bookings.findById(bookingId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Booking not found"
                        )
                );

        Payment payment = payments.findById(bookingId)
                .orElse(null);

        List<GatewayOrder> gatewayOrders =
                orders.findByBookingIdOrderByCreatedAtDesc(
                        bookingId
                );

        BigDecimal invoiceAmount = Optional
                .ofNullable(booking.getVisitingCharge())
                .orElse(BigDecimal.ZERO)
                .add(
                        booking.getCharges()
                                .stream()
                                .map(BookingCharge::getAmount)
                                .reduce(
                                        BigDecimal.ZERO,
                                        BigDecimal::add
                                )
                );

        List<String> warnings = new ArrayList<>();

        boolean invoiceApproved =
                booking.getStatus() == BookingStatus.COMPLETED &&
                        booking.getBillingStatus() == BillingStatus.APPROVED;

        boolean paymentPaid =
                payment != null &&
                        "PAID".equals(payment.status);

        if (payment != null &&
                payment.amount.compareTo(invoiceAmount) != 0) {
            warnings.add("PAYMENT_AMOUNT_MISMATCH");
        }

        if (payment != null && !invoiceApproved) {
            warnings.add("PAYMENT_WITH_UNAPPROVED_INVOICE");
        }

        long activeSandboxOrders = gatewayOrders.stream()
                .filter(order -> "SANDBOX".equals(order.mode))
                .filter(order -> "CREATED".equals(order.status))
                .count();

        long successfulSandboxOrders = gatewayOrders.stream()
                .filter(order -> "SANDBOX".equals(order.mode))
                .filter(order ->
                        "SIMULATED_SUCCESS".equals(order.status))
                .count();

        if (activeSandboxOrders > 1) {
            warnings.add("MULTIPLE_ACTIVE_SANDBOX_ORDERS");
        }

        if (payment != null && "PENDING".equals(payment.status) && activeSandboxOrders > 0) {
            warnings.add("PENDING_PAYMENT_WITH_ACTIVE_SANDBOX_ORDER");
        }
        if (!invoiceApproved && activeSandboxOrders > 0) {
            warnings.add("ACTIVE_SANDBOX_WITH_UNAPPROVED_INVOICE");
        }
        if (paymentPaid && activeSandboxOrders > 0) {
            warnings.add("PAID_WITH_ACTIVE_SANDBOX_ORDER");
        }

        for (GatewayOrder order : gatewayOrders) {

            if ("SANDBOX".equals(order.mode) &&
                    "CREATED".equals(order.status) &&
                    order.amount.compareTo(invoiceAmount) != 0) {

                warnings.add(
                        "SANDBOX_AMOUNT_MISMATCH:" + order.reference
                );
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("bookingId", bookingId);
        result.put("bookingStatus", booking.getStatus());
        result.put("billingStatus", booking.getBillingStatus());
        result.put("invoiceAmount", invoiceAmount);
        result.put("invoiceApproved", invoiceApproved);

        result.put(
                "paymentStatus",
                payment == null ? "UNPAID" : payment.status
        );

        result.put(
                "paymentMethod",
                payment == null ? "NONE" : payment.method
        );

        result.put("activeSandboxOrders", activeSandboxOrders);
        result.put("successfulSandboxOrders", successfulSandboxOrders);
        result.put("gatewayOrderCount", gatewayOrders.size());
        result.put("consistent", warnings.isEmpty());
        result.put("warnings", warnings);
        result.put("liveGatewayEnabled", false);

        return result;
    }
}