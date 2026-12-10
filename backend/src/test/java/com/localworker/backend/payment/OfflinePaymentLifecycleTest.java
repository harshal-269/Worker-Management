package com.localworker.backend.payment;

import com.localworker.backend.model.GatewayOrder;
import com.localworker.backend.service.RazorpayWebhookVerificationService;
import org.junit.jupiter.api.Test;
import org.json.JSONObject;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import static org.junit.jupiter.api.Assertions.*;

class OfflinePaymentLifecycleTest {
    private static final String SECRET = "synthetic-fixture-only";
    private final GatewayReconciliationValidator validator = new GatewayReconciliationValidator(new GatewayPaymentValidator());
    private final RazorpayWebhookVerificationService verifier = new RazorpayWebhookVerificationService(new RazorpayWebhookVerifier(), new RazorpayWebhookParser(new RazorpayResponseMapper()));

    private GatewayOrder order() {
        GatewayOrder order = new GatewayOrder();
        order.provider = "RAZORPAY";
        order.mode = "TEST";
        order.status = "CREATED";
        order.providerOrderId = "order_fixture";
        order.amount = new BigDecimal("200.00");
        order.currency = "INR";
        return order;
    }
    private GatewayPaymentValidator.PaymentDetails payment(String id, long amount, String status) throws Exception {
        String body = new JSONObject().put("event", "payment.captured").put("payload", new JSONObject().put("payment", new JSONObject().put("entity", new JSONObject().put("id", id).put("order_id", "order_fixture").put("amount", amount).put("currency", "INR").put("status", status)))).toString();
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        var result = verifier.verify(body, HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8))), SECRET);
        assertTrue(result.verified());
        return result.event().payment();
    }
    @Test void capturedFixtureReconciles() throws Exception {
        assertTrue(validator.validate(order(), payment("pay_fixture", 20000, "captured")).valid());
    }
    @Test void signedWrongAmountRejected() throws Exception {
        assertFalse(validator.validate(order(), payment("pay_fixture", 10000, "captured")).valid());
    }
    @Test void signedUncapturedPaymentRejected() throws Exception {
        assertFalse(validator.validate(order(), payment("pay_fixture", 20000, "authorized")).valid());
    }
    @Test void cancelledOrderRejected() throws Exception {
        var order = order(); order.status = "CANCELLED";
        assertFalse(validator.validate(order, payment("pay_fixture", 20000, "captured")).valid());
    }
    @Test void differentPaymentOnCapturedOrderRejected() throws Exception {
        var order = order(); order.status = "CAPTURED"; order.providerPaymentId = "pay_original";
        assertFalse(validator.validate(order, payment("pay_fixture", 20000, "captured")).valid());
    }
    @Test void liveOrderRejected() throws Exception {
        var order = order(); order.mode = "LIVE";
        assertFalse(validator.validate(order, payment("pay_fixture", 20000, "captured")).valid());
    }
}
