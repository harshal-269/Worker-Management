package com.localworker.backend.payment;

import com.razorpay.Utils;
import org.springframework.stereotype.Component;

@Component
public class RazorpayWebhookVerifier {

    public boolean verify(
            String rawBody,
            String signature,
            String secret
    ) {

        if (rawBody == null || rawBody.isBlank()
                || signature == null || signature.isBlank()
                || secret == null || secret.isBlank()) {

            return false;
        }

        try {

            return Utils.verifyWebhookSignature(
                    rawBody,
                    signature,
                    secret
            );

        } catch (Exception exception) {

            return false;
        }
    }
}