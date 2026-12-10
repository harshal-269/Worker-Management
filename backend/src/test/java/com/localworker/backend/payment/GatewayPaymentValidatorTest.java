package com.localworker.backend.payment;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class GatewayPaymentValidatorTest {

    private final GatewayPaymentValidator validator =
            new GatewayPaymentValidator();

    private final BigDecimal amount =
            new BigDecimal("200.00");

    private GatewayPaymentValidator.ValidationResult check(
            String orderId,
            String paymentId,
            long paise,
            String currency,
            String status
    ) {

        return validator.validate(
                "order_test_001",
                amount,
                "INR",
                new GatewayPaymentValidator.PaymentDetails(
                        orderId,
                        paymentId,
                        paise,
                        currency,
                        status
                )
        );
    }

    @Test
    void validPaymentDetailsShouldPass() {

        assertTrue(check(
                "order_test_001",
                "pay_test_001",
                20000,
                "INR",
                "captured"
        ).valid());
    }

    @Test
    void incorrectOrderShouldFail() {

        assertFalse(check(
                "order_wrong",
                "pay_test_001",
                20000,
                "INR",
                "captured"
        ).valid());
    }

    @Test
    void incorrectAmountShouldFail() {

        assertFalse(check(
                "order_test_001",
                "pay_test_001",
                10000,
                "INR",
                "captured"
        ).valid());
    }

    @Test
    void incorrectCurrencyShouldFail() {

        assertFalse(check(
                "order_test_001",
                "pay_test_001",
                20000,
                "USD",
                "captured"
        ).valid());
    }

    @Test
    void authorizedButNotCapturedShouldFail() {

        assertFalse(check(
                "order_test_001",
                "pay_test_001",
                20000,
                "INR",
                "authorized"
        ).valid());
    }

    @Test
    void failedPaymentShouldFail() {

        assertFalse(check(
                "order_test_001",
                "pay_test_001",
                20000,
                "INR",
                "failed"
        ).valid());
    }

    @Test
    void missingPaymentIdShouldFail() {

        assertFalse(check(
                "order_test_001",
                "",
                20000,
                "INR",
                "captured"
        ).valid());
    }

    @Test
    void amountConversionShouldBeAccurate() {

        assertEquals(
                20050L,
                validator.toPaise(
                        new BigDecimal("200.50")
                )
        );
    }

    @Test
    void negativeAmountShouldBeRejected() {

        assertThrows(
                IllegalArgumentException.class,
                () -> validator.toPaise(
                        new BigDecimal("-100.00")
                )
        );
    }

    @Test
    void fractionalPaiseShouldBeRejected() {

        assertThrows(
                ArithmeticException.class,
                () -> validator.toPaise(
                        new BigDecimal("200.001")
                )
        );
    }
}