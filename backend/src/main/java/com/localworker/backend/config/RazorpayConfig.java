package com.localworker.backend.config;

import org.springframework.context.annotation.Configuration;

@Configuration
public class RazorpayConfig {

    public String getProvider() {
        return "RAZORPAY";
    }

    public String getCurrency() {
        return "INR";
    }

    public String getMode() {
        return "TEST";
    }

    public boolean isLiveEnabled() {
        return false;
    }
}