package com.localworker.backend.payment;

import com.localworker.backend.model.GatewayOrder;
import org.springframework.stereotype.Component;

@Component
public class GatewayReconciliationValidator {

    private final GatewayPaymentValidator validator;

    public GatewayReconciliationValidator(
            GatewayPaymentValidator validator
    ) {
        this.validator = validator;
    }

    public record Result(
            boolean valid,
            String message
    ) {}

    public Result validate(
            GatewayOrder order,
            GatewayPaymentValidator.PaymentDetails payment
    ) {

        if (order == null || payment == null) {
            return rejected("Missing order or payment");
        }

        if (!"RAZORPAY".equals(order.provider)
                || !"TEST".equals(order.mode)) {

            return rejected(
                    "Only provider test orders are supported"
            );
        }

        if (order.providerPaymentId != null
                && !order.providerPaymentId.equals(
                payment.paymentId()
        )) {

            return rejected("Payment ID mismatch");
        }

        try {

            GatewayOrderState current =
                    GatewayOrderState.valueOf(order.status);

            if (!current.canTransitionTo(
                    GatewayOrderState.CAPTURED
            )) {

                return rejected("Invalid order transition");
            }

            var result = validator.validate(
                    order.providerOrderId,
                    order.amount,
                    order.currency,
                    payment
            );

            if (!result.valid()) {
                return rejected(result.message());
            }

            return new Result(
                    true,
                    "Order reconciliation checks passed"
            );

        } catch (RuntimeException exception) {

            return rejected("Invalid stored order details");
        }
    }

    private Result rejected(String message) {

        return new Result(false, message);
    }
}
