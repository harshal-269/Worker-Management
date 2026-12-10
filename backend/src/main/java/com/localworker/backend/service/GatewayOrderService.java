package com.localworker.backend.service;

import com.localworker.backend.model.GatewayOrder;
import com.localworker.backend.payment.PaymentGateway;
import com.localworker.backend.repository.GatewayOrderRepository;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@Service
public class GatewayOrderService {

    private final GatewayOrderRepository orderRepository;
    private final PaymentGateway paymentGateway;
    private final PaymentService paymentService;

    public GatewayOrderService(
            GatewayOrderRepository orderRepository,
            PaymentGateway paymentGateway,
            PaymentService paymentService
    ) {
        this.orderRepository = orderRepository;
        this.paymentGateway = paymentGateway;
        this.paymentService = paymentService;
    }

    public String getProvider() {
        return paymentGateway.getProvider();
    }

    public boolean isGatewayAvailable() {
        return paymentGateway.isAvailable();
    }

    private void authorize(
            Long bookingId,
            Authentication authentication
    ) {
        if (authentication == null ||
                !authentication.isAuthenticated()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED
            );
        }

        if (bookingId == null || bookingId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid booking ID"
            );
        }

        paymentService.get(bookingId, authentication);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getGatewayStatus(
            Long bookingId,
            Authentication authentication
    ) {
        authorize(bookingId, authentication);

        return Map.of(
                "provider", getProvider(),
                "enabled", isGatewayAvailable(),
                "mode", "DISABLED"
        );
    }

    @Transactional(readOnly = true)
    public List<GatewayOrder> getOrderHistory(
            Long bookingId,
            Authentication authentication
    ) {
        authorize(bookingId, authentication);

        return orderRepository
                .findByBookingIdOrderByCreatedAtDesc(bookingId);
    }

    @Transactional(readOnly = true)
    public GatewayOrder getOrderByReference(
            String reference,
            Authentication authentication
    ) {
        if (reference == null || reference.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Order reference is required"
            );
        }

        GatewayOrder order = orderRepository
                .findByReference(reference)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Gateway order not found"
                        )
                );

        authorize(order.bookingId, authentication);

        return order;
    }
}