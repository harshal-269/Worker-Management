
package com.localworker.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RazorpayConfig {

    @Value("${RAZORPAY_KEY_ID:}")
    private String keyId;

    @Value("${RAZORPAY_KEY_SECRET:}")
    private String keySecret;

    @Value("${RAZORPAY_WEBHOOK_SECRET:}")
    private String webhookSecret;

    public String getProvider() {
        return "RAZORPAY";
    }

    public String getCurrency() {
        return "INR";
    }

    public String getMode() {
        return "TEST";
    }

    public String getKeyId() {
        return keyId;
    }

    public String getKeySecret() {
        return keySecret;
    }

    public String getWebhookSecret() {
        return webhookSecret;
    }

    public boolean hasCredentials() {
        return keyId != null
                && keyId.startsWith("rzp_test_")
                && keyId.length() > "rzp_test_".length()
                && keySecret != null
                && !keySecret.isBlank();
    }

    public boolean hasWebhookSecret() {
        return webhookSecret != null
                && !webhookSecret.isBlank();
    }

    public boolean isLiveEnabled() {
        return false;
    }
}
