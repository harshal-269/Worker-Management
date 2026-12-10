package com.localworker.backend.payment;

import com.localworker.backend.config.RazorpayConfig;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class RazorpayGateway implements PaymentGateway {

    private final RazorpayConfig config;

    public RazorpayGateway(RazorpayConfig config) {
        this.config = config;
    }

    @Override
    public String getProvider() {
        return config.getProvider();
    }

    @Override
    public boolean isAvailable() {
        return false;
    }

    @Override
    public GatewayOrderResult createOrder(
            String reference,
            BigDecimal amount,
            String currency
    ) {
        throw new IllegalStateException(
                "External Razorpay processing is disabled."
        );
    }
}