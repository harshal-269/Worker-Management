
package com.localworker.backend.payment;

import java.math.BigDecimal;

public interface PaymentGateway {

    String getProvider();

    boolean isAvailable();

    GatewayOrderResult createOrder(
            String reference,
            BigDecimal amount,
            String currency
    );

    GatewayPaymentValidator.PaymentDetails fetchPayment(
            String paymentId
    );

    record GatewayOrderResult(
            String providerOrderId,
            String reference,
            BigDecimal amount,
            String currency,
            String status
    ) {}
}
