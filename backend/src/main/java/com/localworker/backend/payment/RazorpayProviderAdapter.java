package com.localworker.backend.payment;

import org.json.JSONObject;
import java.math.BigDecimal;

public class RazorpayProviderAdapter {

    private final RazorpayTransport transport;
    private final GatewayPaymentValidator validator;
    private final RazorpayOrderMapper orderMapper;
    private final RazorpayResponseMapper paymentMapper;

    public RazorpayProviderAdapter(
            RazorpayTransport transport,
            GatewayPaymentValidator validator,
            RazorpayOrderMapper orderMapper,
            RazorpayResponseMapper paymentMapper
    ) {
        this.transport = transport;
        this.validator = validator;
        this.orderMapper = orderMapper;
        this.paymentMapper = paymentMapper;
    }

    public RazorpayOrderMapper.OrderDetails createOrder(
            String reference,
            BigDecimal amount
    ) {

        if (reference == null || reference.isBlank()
                || reference.length() > 40) {
            throw new IllegalArgumentException(
                    "Invalid order reference"
            );
        }

        JSONObject request = new JSONObject()
                .put("amount", validator.toPaise(amount))
                .put("currency", "INR")
                .put("receipt", reference)
                .put("partial_payment", false);

        var order = orderMapper.map(
                transport.createOrder(request)
        );

        if (!reference.equals(order.reference())
                || amount.compareTo(order.amount()) != 0
                || !"INR".equals(order.currency())
                || !"created".equals(order.status())) {

            throw new IllegalStateException(
                    "Unexpected provider order response"
            );
        }

        return order;
    }

    public RazorpayOrderMapper.OrderDetails fetchOrder(
            String orderId
    ) {

        var order = orderMapper.map(
                transport.fetchOrder(orderId)
        );

        if (!orderId.equals(order.orderId())) {
            throw new IllegalStateException(
                    "Order ID mismatch"
            );
        }

        return order;
    }

    public GatewayPaymentValidator.PaymentDetails fetchPayment(
            String paymentId
    ) {

        var payment = paymentMapper.mapPayment(
                transport.fetchPayment(paymentId)
        );

        if (!paymentId.equals(payment.paymentId())) {
            throw new IllegalStateException(
                    "Payment ID mismatch"
            );
        }

        return payment;
    }
}