
package com.localworker.backend.payment;

import com.localworker.backend.config.RazorpayConfig;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class RazorpayGateway implements PaymentGateway {

    private final RazorpayConfig config;
    private final RazorpayProviderAdapter adapter;

    public RazorpayGateway(
            RazorpayConfig config,
            ObjectProvider<RazorpayProviderAdapter> adapterProvider
    ) {
        this.config = config;
        this.adapter = adapterProvider.getIfAvailable();
    }

    @Override
    public String getProvider() {
        return config.getProvider();
    }

    @Override
    public boolean isAvailable() {
        return config.hasCredentials() && adapter != null;
    }

    @Override
    public GatewayOrderResult createOrder(
            String reference,
            BigDecimal amount,
            String currency
    ) {
        if (!isAvailable()) {
            throw new IllegalStateException(
                    "Razorpay is not configured."
            );
        }

        if (!config.getCurrency().equals(currency)) {
            throw new IllegalArgumentException(
                    "Unsupported payment currency."
            );
        }

        RazorpayOrderMapper.OrderDetails order =
                adapter.createOrder(reference, amount);

        return new GatewayOrderResult(
                order.orderId(),
                order.reference(),
                order.amount(),
                order.currency(),
                order.status()
        );
    }

    @Override
    public GatewayPaymentValidator.PaymentDetails fetchPayment(
            String paymentId
    ) {
        if (!isAvailable()) {
            throw new IllegalStateException(
                    "Razorpay is not configured."
            );
        }

        return adapter.fetchPayment(paymentId);
    }
}
