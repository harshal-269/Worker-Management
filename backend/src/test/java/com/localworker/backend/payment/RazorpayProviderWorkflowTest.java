package com.localworker.backend.payment;

import com.localworker.backend.service.RazorpayWebhookVerificationService;
import org.json.JSONObject;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

class RazorpayProviderWorkflowTest {

    private static final String SECRET =
            "offline-webhook-test-secret";

    private final RazorpayOrderMapper orderMapper =
            new RazorpayOrderMapper();

    private final RazorpayWebhookVerificationService service =
            new RazorpayWebhookVerificationService(
                    new RazorpayWebhookVerifier(),
                    new RazorpayWebhookParser(
                            new RazorpayResponseMapper()
                    )
            );

    private String signature(String body) throws Exception {

        Mac mac = Mac.getInstance("HmacSHA256");

        mac.init(new SecretKeySpec(
                SECRET.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"
        ));

        return HexFormat.of().formatHex(
                mac.doFinal(
                        body.getBytes(StandardCharsets.UTF_8)
                )
        );
    }

    private String payload() {

        JSONObject payment = new JSONObject()
                .put("id", "pay_test_001")
                .put("order_id", "order_test_001")
                .put("amount", 20000)
                .put("currency", "INR")
                .put("status", "captured");

        return new JSONObject()
                .put("event", "payment.captured")
                .put("payload", new JSONObject()
                        .put("payment", new JSONObject()
                                .put("entity", payment)))
                .toString();
    }

    @Test
    void orderResponseShouldMapCorrectly() {

        JSONObject response = new JSONObject()
                .put("id", "order_test_001")
                .put("receipt", "booking_test_001")
                .put("amount", 20000)
                .put("currency", "INR")
                .put("status", "created");

        var order = orderMapper.map(response);

        assertEquals(
                "order_test_001",
                order.orderId()
        );

        assertEquals(
                new BigDecimal("200.00"),
                order.amount()
        );
    }

    @Test
    void validWebhookShouldPass() throws Exception {

        String body = payload();

        var result = service.verify(
                body,
                signature(body),
                SECRET
        );

        assertTrue(result.verified());

        assertEquals(
                "payment.captured",
                result.event().event()
        );

        assertEquals(
                20000L,
                result.event().payment().amountInPaise()
        );
    }

    @Test
    void modifiedPayloadShouldFail() throws Exception {

        String original = payload();

        String modified = original.replace(
                "20000",
                "10000"
        );

        assertFalse(service.verify(
                modified,
                signature(original),
                SECRET
        ).verified());
    }

    @Test
    void invalidSignatureShouldFail() {

        assertFalse(service.verify(
                payload(),
                "invalid",
                SECRET
        ).verified());
    }

    @Test
    void missingSignatureShouldFail() {

        assertFalse(service.verify(
                payload(),
                null,
                SECRET
        ).verified());
    }

    @Test
    void malformedPayloadShouldFail() throws Exception {

        String body = "invalid-json";

        assertFalse(service.verify(
                body,
                signature(body),
                SECRET
        ).verified());
    }

    @Test
    void unsupportedEventShouldNotProducePayment()
            throws Exception {

        String body = new JSONObject()
                .put("event", "order.paid")
                .toString();

        var result = service.verify(
                body,
                signature(body),
                SECRET
        );

        assertTrue(result.verified());
        assertNull(result.event().payment());
    }
}