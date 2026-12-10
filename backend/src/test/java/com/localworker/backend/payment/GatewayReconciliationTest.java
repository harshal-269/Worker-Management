package com.localworker.backend.payment;

import com.localworker.backend.model.GatewayOrder;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class GatewayReconciliationTest {

    private final GatewayReconciliationValidator validator =
            new GatewayReconciliationValidator(
                    new GatewayPaymentValidator()
            );

    private GatewayOrder order() {

        GatewayOrder order = new GatewayOrder();

        order.bookingId = 1L;
        order.reference = "offline_test_reference";
        order.provider = "RAZORPAY";
        order.providerOrderId = "order_test_001";
        order.amount = new BigDecimal("200.00");
        order.currency = "INR";
        order.mode = "TEST";
        order.status = "CREATED";

        return order;
    }

    private GatewayPaymentValidator.PaymentDetails payment() {

        return new GatewayPaymentValidator.PaymentDetails(
                "order_test_001",
                "pay_test_001",
                20000,
                "INR",
                "captured"
        );
    }

    @Test
    void validOrderShouldPass() {

        assertTrue(
                validator.validate(
                        order(),
                        payment()
                ).valid()
        );
    }

    @Test
    void cancelledOrderShouldFail() {

        GatewayOrder order = order();
        order.status = "CANCELLED";

        assertFalse(
                validator.validate(
                        order,
                        payment()
                ).valid()
        );
    }

    @Test
    void incorrectAmountShouldFail() {

        GatewayOrder order = order();
        order.amount = new BigDecimal("500.00");

        assertFalse(
                validator.validate(
                        order,
                        payment()
                ).valid()
        );
    }

    @Test
    void differentPaymentIdShouldFail() {

        GatewayOrder order = order();
        order.providerPaymentId = "pay_other";

        assertFalse(
                validator.validate(
                        order,
                        payment()
                ).valid()
        );
    }

    @Test
    void sandboxOrderShouldBeRejected() {

        GatewayOrder order = order();
        order.mode = "SANDBOX";

        assertFalse(
                validator.validate(
                        order,
                        payment()
                ).valid()
        );
    }

    @Test
    void liveOrderShouldBeRejected() {

        GatewayOrder order = order();
        order.mode = "LIVE";

        assertFalse(
                validator.validate(
                        order,
                        payment()
                ).valid()
        );
    }

    @Test
    void capturedOrderCannotBecomeFailed() {

        assertFalse(
                GatewayOrderState.CAPTURED.canTransitionTo(
                        GatewayOrderState.FAILED
                )
        );
    }

    @Test
    void repeatedCapturedStateIsAllowed() {

        assertTrue(
                GatewayOrderState.CAPTURED.canTransitionTo(
                        GatewayOrderState.CAPTURED
                )
        );
    }

    @Test
    void createdOrderCanBecomeCaptured() {

        assertTrue(
                GatewayOrderState.CREATED.canTransitionTo(
                        GatewayOrderState.CAPTURED
                )
        );
    }
}