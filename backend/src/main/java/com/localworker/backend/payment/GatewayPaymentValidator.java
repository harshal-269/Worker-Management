package com.localworker.backend.payment;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Component
public class GatewayPaymentValidator {

    public record PaymentDetails(
            String orderId,
            String paymentId,
            long amountInPaise,
            String currency,
            String status
    ) {}

    public record ValidationResult(
            boolean valid,
            String message
    ) {}

    public long toPaise(BigDecimal amount) {

        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException(
                    "Invalid payment amount"
            );
        }

        return amount
                .setScale(2, RoundingMode.UNNECESSARY)
                .movePointRight(2)
                .longValueExact();
    }

    public ValidationResult validate(
            String expectedOrderId,
            BigDecimal expectedAmount,
            String expectedCurrency,
            PaymentDetails payment
    ) {

        if (payment == null) {
            return invalid("Payment details missing");
        }

        if (expectedOrderId == null ||
                expectedOrderId.isBlank() ||
                !expectedOrderId.equals(payment.orderId())) {

            return invalid("Order ID mismatch");
        }

        if (payment.paymentId() == null ||
                payment.paymentId().isBlank()) {

            return invalid("Payment ID missing");
        }

        long expectedPaise;
        try {
            expectedPaise = toPaise(expectedAmount);
        } catch (IllegalArgumentException | ArithmeticException exception) {
            return invalid("Invalid stored payment amount");
        }

        if (expectedPaise != payment.amountInPaise()) {
            return invalid("Payment amount mismatch");
        }

        if (expectedCurrency == null ||
                !expectedCurrency.equals(payment.currency())) {

            return invalid("Currency mismatch");
        }

        if (!"captured".equals(payment.status())) {
            return invalid("Payment is not captured");
        }

        return new ValidationResult(
                true,
                "Payment details match"
        );
    }

    private ValidationResult invalid(String message) {

        return new ValidationResult(false, message);
    }
}