package com.localworker.backend.service;

import com.localworker.backend.model.*;
import com.localworker.backend.payment.GatewayPaymentValidator;
import com.localworker.backend.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import jakarta.persistence.EntityManager;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

@Service
public class SandboxOrderService {

    private final BookingRepository bookings;
    private final GatewayOrderRepository orders;
    private final PaymentRepository payments;
    private final EntityManager entityManager;

    public SandboxOrderService(
            BookingRepository bookings,
            GatewayOrderRepository orders,
            PaymentRepository payments,
            EntityManager entityManager
    ) {
        this.bookings = bookings;
        this.orders = orders;
        this.payments = payments;
        this.entityManager = entityManager;
    }

    private void requireAuthentication(
            Authentication authentication
    ) {
        if (authentication == null ||
                !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED
            );
        }
    }

    private void authorizeCustomer(
            Booking booking,
            Authentication authentication
    ) {
        requireAuthentication(authentication);

        boolean customer = authentication
                .getAuthorities()
                .stream()
                .anyMatch(a ->
                        a.getAuthority().equals("ROLE_CUSTOMER")
                );

        if (!customer ||
                !authentication.getName().equalsIgnoreCase(
                        booking.getCustomer().getEmail()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN
            );
        }
    }

    // Create sandbox order

    @Transactional
    public GatewayOrder createOrder(
            Long bookingId,
            Authentication authentication
    ) {
        requireAuthentication(authentication);

        Booking booking = bookings.findForUpdate(bookingId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Booking not found"
                        )
                );

        authorizeCustomer(booking, authentication);

        if (booking.getStatus() != BookingStatus.COMPLETED ||
                booking.getBillingStatus() != BillingStatus.APPROVED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Booking and invoice must be approved"
            );
        }

        Payment payment = payments.findById(bookingId)
                .orElse(null);

        if (payment != null &&
                ("PAID".equals(payment.status) ||
                        "PENDING".equals(payment.status))) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Existing payment is paid or pending"
            );
        }

        BigDecimal amount = Optional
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

        try {
            new GatewayPaymentValidator().toPaise(amount);
            if (amount.precision() > 14 || amount.compareTo(new BigDecimal("999999999999.99")) > 0) throw new IllegalArgumentException();
        } catch (IllegalArgumentException | ArithmeticException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid invoice amount"
            );
        }

        Optional<GatewayOrder> existing =
                orders.findFirstByBookingIdAndModeAndStatusOrderByCreatedAtDesc(
                        bookingId,
                        "SANDBOX",
                        "CREATED"
                );

        if (existing.isPresent()) {
            GatewayOrder current = existing.get();
            if (!"LOCAL_SANDBOX".equals(current.provider) ||
                    current.amount.compareTo(amount) != 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Cancel the outdated sandbox order before retrying");
            }
            return current;
        }

        GatewayOrder order = new GatewayOrder();

        order.bookingId = bookingId;
        order.reference = "sandbox_" + UUID.randomUUID().toString().replace("-", "");
        order.provider = "LOCAL_SANDBOX";
        order.amount = amount;
        order.currency = "INR";
        order.mode = "SANDBOX";
        order.status = "CREATED";

        return orders.save(order);
    }

    // Update sandbox order status

    @Transactional
    public GatewayOrder updateStatus(
            String reference,
            String action,
            Authentication authentication
    ) {
        requireAuthentication(authentication);

        if (reference == null || reference.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Order reference is required"
            );
        }

        GatewayOrder order = orders.findByReference(reference)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Sandbox order not found"
                        )
                );

        Booking booking = bookings.findForUpdate(order.bookingId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Booking not found"
                        )
                );

        authorizeCustomer(booking, authentication);

        // Reload order state after acquiring the booking lock.
        entityManager.refresh(order);

        if (!"SANDBOX".equals(order.mode) ||
                !"LOCAL_SANDBOX".equals(order.provider)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only sandbox orders are supported"
            );
        }

        if (!"CREATED".equals(order.status)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order is already finalized"
            );
        }

        if (action == null || action.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Action is required"
            );
        }

        switch (action) {

            case "SUCCESS" -> {
                if (booking.getStatus() != BookingStatus.COMPLETED ||
                        booking.getBillingStatus() != BillingStatus.APPROVED) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Invoice is no longer approved");
                }
                Payment payment = payments.findById(order.bookingId).orElse(null);
                BigDecimal total = Optional.ofNullable(booking.getVisitingCharge())
                        .orElse(BigDecimal.ZERO).add(booking.getCharges().stream()
                                .map(BookingCharge::getAmount)
                                .reduce(BigDecimal.ZERO, BigDecimal::add));
                if (total.signum() <= 0 || order.amount.compareTo(total) != 0 ||
                        (payment != null && ("PAID".equals(payment.status) ||
                                "PENDING".equals(payment.status)))) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Sandbox order conflicts with current invoice or payment");
                }
                order.status = "SIMULATED_SUCCESS";
            }

            case "FAIL" ->
                    order.status = "FAILED";

            case "CANCEL" ->
                    order.status = "CANCELLED";

            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid sandbox action"
            );
        }

        return orders.save(order);
    }
}