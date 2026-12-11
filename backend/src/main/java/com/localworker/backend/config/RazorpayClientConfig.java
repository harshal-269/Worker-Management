
package com.localworker.backend.config;

import com.localworker.backend.payment.*;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;

import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConditionalOnExpression(
        "'${RAZORPAY_KEY_ID:}' != '' && '${RAZORPAY_KEY_SECRET:}' != ''"
)
public class RazorpayClientConfig {


    @Bean
    public RazorpayClient razorpayClient(
            RazorpayConfig config
    ) throws RazorpayException {

        if (!config.hasCredentials()) {
            throw new IllegalStateException(
                    "Only Razorpay test credentials are supported"
            );
        }

        return new RazorpayClient(
                config.getKeyId(),
                config.getKeySecret()
        );
    }


    @Bean
    public RazorpayTransport razorpayTransport(
            RazorpayClient client
    ) {
        return new RazorpaySdkTransport(client);
    }

    @Bean
    public RazorpayProviderAdapter razorpayProviderAdapter(
            RazorpayTransport transport,
            GatewayPaymentValidator validator,
            RazorpayOrderMapper orderMapper,
            RazorpayResponseMapper responseMapper
    ) {
        return new RazorpayProviderAdapter(
                transport,
                validator,
                orderMapper,
                responseMapper
        );
    }
}
