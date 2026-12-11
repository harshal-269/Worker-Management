
package com.localworker.backend.service;

import com.localworker.backend.config.RazorpayConfig;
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
import java.util.UUID;

@Service
public class GatewayOrderService {

    private final GatewayOrderRepository orderRepository;
    private final PaymentGateway paymentGateway;
    private final PaymentService paymentService;
    private final ProviderOrderPreparationService preparationService;
    private final RazorpayConfig razorpayConfig;

    public GatewayOrderService(
            GatewayOrderRepository orderRepository,
            PaymentGateway paymentGateway,
            PaymentService paymentService,
            ProviderOrderPreparationService preparationService,
            RazorpayConfig razorpayConfig
    ) {
        this.orderRepository = orderRepository;
        this.paymentGateway = paymentGateway;
        this.paymentService = paymentService;
        this.preparationService = preparationService;
        this.razorpayConfig = razorpayConfig;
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
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }

        if (bookingId == null || bookingId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid booking ID"
            );
        }

        paymentService.get(bookingId, authentication);
    }

    public record CreateOrderResponse(
            Long bookingId,
            String keyId,
            String orderId,
            String reference,
            long amount,
            String currency,
            String provider,
            String mode
    ) {}

    private CreateOrderResponse response(
            Long bookingId,
            String orderId,
            String reference,
            long amount,
            String currency
    ) {
        return new CreateOrderResponse(
                bookingId,
                razorpayConfig.getKeyId(),
                orderId,
                reference,
                amount,
                currency,
                "RAZORPAY",
                "TEST"
        );
    }

    @Transactional
    public CreateOrderResponse createOrder(
            Long bookingId,
            Authentication authentication
    ) {
        if (!paymentGateway.isAvailable()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay is not configured"
            );
        }

        // Validate booking, ownership, invoice and amount.
        // This also allows an existing CREATED Razorpay Test order.
        ProviderOrderPreparationService.PreparedOrder prepared =
                preparationService.prepareForOrderReuse(
                        bookingId,
                        authentication
                );

        // Reuse an existing valid Razorpay order.
        GatewayOrder existingOrder = orderRepository
                .findFirstByBookingIdAndModeAndStatusOrderByCreatedAtDesc(
                        bookingId,
                        "TEST",
                        "CREATED"
                )
                .orElse(null);

        if (existingOrder != null) {

            if (!"RAZORPAY".equals(existingOrder.provider) ||
                    existingOrder.providerOrderId == null ||
                    existingOrder.amount.compareTo(prepared.amount()) != 0 ||
                    !prepared.currency().equals(existingOrder.currency)) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Existing Razorpay order does not match the current invoice"
                );
            }

            return response(
                    bookingId,
                    existingOrder.providerOrderId,
                    existingOrder.reference,
                    prepared.amountInPaise(),
                    prepared.currency()
            );
        }

        // No reusable order exists. Create a new one.
        String reference = "lw_" +
                UUID.randomUUID().toString().replace("-", "");

        GatewayOrder order = new GatewayOrder();

        order.bookingId = prepared.bookingId();
        order.reference = reference;
        order.provider = "RAZORPAY";
        order.amount = prepared.amount();
        order.currency = prepared.currency();
        order.mode = "TEST";
        order.status = "DRAFT";

        order = orderRepository.saveAndFlush(order);

        try {
            PaymentGateway.GatewayOrderResult result =
                    paymentGateway.createOrder(
                            reference,
                            prepared.amount(),
                            prepared.currency()
                    );

            if (result == null ||
                    result.providerOrderId() == null ||
                    !reference.equals(result.reference()) ||
                    result.amount() == null ||
                    result.amount().compareTo(prepared.amount()) != 0 ||
                    !prepared.currency().equals(result.currency()) ||
                    !"created".equals(result.status())) {

                throw new IllegalStateException(
                        "Invalid Razorpay order response"
                );
            }

            order.providerOrderId = result.providerOrderId();
            order.status = "CREATED";

            orderRepository.save(order);

            return response(
                    bookingId,
                    result.providerOrderId(),
                    reference,
                    prepared.amountInPaise(),
                    prepared.currency()
            );

        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to create Razorpay order. Please retry."
            );
        }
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
                "mode", isGatewayAvailable() ? "TEST" : "DISABLED"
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
