package com.localworker.backend.payment;

import org.json.JSONObject;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class RazorpayOrderMapper {

    public record OrderDetails(
            String orderId,
            String reference,
            BigDecimal amount,
            String currency,
            String status
    ) {}

    public OrderDetails map(JSONObject response) {

        if (response == null) {
            throw new IllegalArgumentException(
                    "Order response missing"
            );
        }

        String id = response.getString("id");
        String reference = response.getString("receipt");
        String currency = response.getString("currency");
        String status = response.getString("status");

        Object rawAmount = response.get("amount");

        if (!(rawAmount instanceof Number number)) {
            throw new IllegalArgumentException(
                    "Invalid amount"
            );
        }

        long paise = new BigDecimal(
                number.toString()
        ).longValueExact();

        if (id.isBlank() || reference.isBlank()
                || paise <= 0 || !"INR".equals(currency)) {

            throw new IllegalArgumentException(
                    "Invalid order details"
            );
        }

        return new OrderDetails(
                id,
                reference,
                BigDecimal.valueOf(paise, 2),
                currency,
                status
        );
    }
}