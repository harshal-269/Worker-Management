package com.localworker.backend.payment;

import org.json.JSONObject;
import org.springframework.stereotype.Component;

@Component
public class RazorpayResponseMapper {

    public GatewayPaymentValidator.PaymentDetails mapPayment(
            JSONObject response
    ) {

        if (response == null) {
            throw new IllegalArgumentException(
                    "Payment response is missing"
            );
        }

        String paymentId = requiredString(response, "id");
        String orderId = requiredString(response, "order_id");
        String currency = requiredString(response, "currency");
        String status = requiredString(response, "status");

        Object rawAmount = response.get("amount");

        if (!(rawAmount instanceof Number number)) {
            throw new IllegalArgumentException(
                    "Invalid payment amount"
            );
        }

        long amount = new java.math.BigDecimal(
                number.toString()
        ).longValueExact();

        if (amount <= 0) {
            throw new IllegalArgumentException(
                    "Payment amount must be positive"
            );
        }

        return new GatewayPaymentValidator.PaymentDetails(
                orderId,
                paymentId,
                amount,
                currency,
                status
        );
    }

    private String requiredString(
            JSONObject response,
            String field
    ) {

        String value = response.getString(field);

        if (value.isBlank()) {
            throw new IllegalArgumentException(
                    "Missing field: " + field
            );
        }

        return value;
    }
}