package com.localworker.backend.payment;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class GatewayAmountSafetyTest {
    private final GatewayPaymentValidator validator = new GatewayPaymentValidator();
    private boolean valid(BigDecimal amount) {
        return validator.validate("order_test", amount, "INR",
            new GatewayPaymentValidator.PaymentDetails("order_test", "pay_test", 100, "INR", "captured")).valid();
    }
    @Test void missingAmountRejected() { assertFalse(valid(null)); }
    @Test void negativeAmountRejected() { assertFalse(valid(new BigDecimal("-1"))); }
    @Test void zeroAmountRejected() { assertFalse(valid(BigDecimal.ZERO)); }
    @Test void fractionalPaiseRejected() { assertFalse(valid(new BigDecimal("1.001"))); }
    @Test void overflowRejected() { assertFalse(valid(new BigDecimal("999999999999999999999"))); }
    @Test void exactAmountAccepted() { assertTrue(valid(new BigDecimal("1.00"))); }
}
