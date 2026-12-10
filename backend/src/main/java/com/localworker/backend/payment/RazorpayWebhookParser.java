package com.localworker.backend.payment;

import org.json.JSONObject;
import org.springframework.stereotype.Component;

@Component
public class RazorpayWebhookParser {

    private final RazorpayResponseMapper mapper;

    public RazorpayWebhookParser(
            RazorpayResponseMapper mapper
    ) {
        this.mapper = mapper;
    }

    public record WebhookEvent(
            String event,
            GatewayPaymentValidator.PaymentDetails payment
    ) {}

    public WebhookEvent parse(String rawBody) {

        JSONObject body = new JSONObject(rawBody);

        String event = body.getString("event");

        if (!"payment.captured".equals(event)
                && !"payment.failed".equals(event)) {

            return new WebhookEvent(event, null);
        }

        JSONObject payment = body
                .getJSONObject("payload")
                .getJSONObject("payment")
                .getJSONObject("entity");

        return new WebhookEvent(
                event,
                mapper.mapPayment(payment)
        );
    }
}