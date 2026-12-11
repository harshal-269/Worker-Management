
package com.localworker.backend.service;

import com.localworker.backend.model.*;
import com.localworker.backend.payment.GatewayPaymentValidator;
import com.localworker.backend.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Optional;

@Service
public class ProviderOrderPreparationService {

    private final BookingRepository bookings;
    private final PaymentRepository payments;
    private final GatewayOrderRepository orders;
    private final GatewayPaymentValidator validator;

    public ProviderOrderPreparationService(
            BookingRepository bookings,
            PaymentRepository payments,
            GatewayOrderRepository orders,
            GatewayPaymentValidator validator
    ) {
        this.bookings = bookings;
        this.payments = payments;
        this.orders = orders;
        this.validator = validator;
    }

    public record PreparedOrder(
            Long bookingId,
            BigDecimal amount,
            long amountInPaise,
            String currency
    ) {}

    @Transactional
    public PreparedOrder prepare(
            Long bookingId,
            Authentication authentication
    ) {
        return prepareInternal(bookingId, authentication, false);
    }

    @Transactional
    public PreparedOrder prepareForOrderReuse(
            Long bookingId,
            Authentication authentication
    ) {
        return prepareInternal(bookingId, authentication, true);
    }

    private PreparedOrder prepareInternal(
            Long bookingId,
            Authentication authentication,
            boolean allowCreatedRazorpayOrder
    ) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }

        if (bookingId == null || bookingId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid booking ID"
            );
        }

        Booking booking = bookings.findForUpdate(bookingId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Booking not found"
                        )
                );

        boolean isCustomer = authentication.getAuthorities()
                .stream()
                .anyMatch(a ->
                        "ROLE_CUSTOMER".equals(a.getAuthority())
                );

        if (!isCustomer ||
                !booking.getCustomer().getEmail()
                        .equalsIgnoreCase(authentication.getName())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        if (booking.getStatus() != BookingStatus.COMPLETED ||
                booking.getBillingStatus() != BillingStatus.APPROVED) {
            throw conflict("Invoice must be approved");
        }

        Payment payment = payments.findById(bookingId).orElse(null);

        if (payment != null &&
                ("PAID".equals(payment.status) ||
                        "PENDING".equals(payment.status))) {
            throw conflict("Existing payment is paid or pending");
        }

        boolean blockingOrder =
                orders.findByBookingIdOrderByCreatedAtDesc(bookingId)
                        .stream()
                        .anyMatch(order -> {

                            boolean active =
                                    "DRAFT".equals(order.status) ||
                                            "CREATED".equals(order.status) ||
                                            "AUTHORIZED".equals(order.status) ||
                                            "CAPTURED".equals(order.status) ||
                                            "SIMULATED_SUCCESS".equals(order.status);

                            boolean reusable =
                                    allowCreatedRazorpayOrder &&
                                            "RAZORPAY".equals(order.provider) &&
                                            "TEST".equals(order.mode) &&
                                            "CREATED".equals(order.status) &&
                                            order.providerOrderId != null;

                            return active && !reusable;
                        });

        if (blockingOrder) {
            throw conflict(
                    "Existing gateway order requires reconciliation"
            );
        }

        BigDecimal amount =
                Optional.ofNullable(booking.getVisitingCharge())
                        .orElse(BigDecimal.ZERO)
                        .add(
                                booking.getCharges()
                                        .stream()
                                        .map(BookingCharge::getAmount)
                                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        );

        try {
            if (amount.compareTo(
                    new BigDecimal("999999999999.99")) > 0) {
                throw new IllegalArgumentException(
                        "Amount exceeds storage limit"
                );
            }

            long paise = validator.toPaise(amount);

            return new PreparedOrder(
                    bookingId,
                    BigDecimal.valueOf(paise, 2),
                    paise,
                    "INR"
            );

        } catch (IllegalArgumentException | ArithmeticException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid invoice amount"
            );
        }
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(
                HttpStatus.CONFLICT,
                message
        );
    }
}
