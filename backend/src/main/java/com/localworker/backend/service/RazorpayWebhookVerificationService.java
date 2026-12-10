package com.localworker.backend.service;

import com.localworker.backend.payment.RazorpayWebhookParser;
import com.localworker.backend.payment.RazorpayWebhookVerifier;
import org.springframework.stereotype.Service;

@Service
public class RazorpayWebhookVerificationService {

    private final RazorpayWebhookVerifier verifier;
    private final RazorpayWebhookParser parser;

    public RazorpayWebhookVerificationService(
            RazorpayWebhookVerifier verifier,
            RazorpayWebhookParser parser
    ) {

        this.verifier = verifier;
        this.parser = parser;
    }

    public record Result(
            boolean verified,
            String message,
            RazorpayWebhookParser.WebhookEvent event
    ) {}

    public Result verify(
            String rawBody,
            String signature,
            String secret
    ) {

        if (!verifier.verify(rawBody, signature, secret)) {

            return new Result(
                    false,
                    "Invalid webhook signature",
                    null
            );
        }

        try {

            var event = parser.parse(rawBody);

            return new Result(
                    true,
                    "Webhook signature verified",
                    event
            );

        } catch (Exception exception) {

            return new Result(
                    false,
                    "Invalid webhook payload",
                    null
            );
        }
    }
}