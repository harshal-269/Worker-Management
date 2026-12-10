package com.localworker.backend.payment;

import com.razorpay.Utils;
import org.json.JSONObject;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

class RazorpaySignatureTest {

    private static final String TEST_SECRET =
            "offline-unit-test-secret";

    private static final String ORDER_ID =
            "order_test_localworker";

    private static final String PAYMENT_ID =
            "pay_test_localworker";

    private String generateTestSignature(
            String orderId,
            String paymentId
    ) throws Exception {

        Mac mac = Mac.getInstance("HmacSHA256");

        mac.init(new SecretKeySpec(
                TEST_SECRET.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"
        ));

        byte[] result = mac.doFinal(
                (orderId + "|" + paymentId)
                        .getBytes(StandardCharsets.UTF_8)
        );

        return HexFormat.of().formatHex(result);
    }

    private JSONObject attributes(
            String orderId,
            String paymentId,
            String signature
    ) {
        return new JSONObject()
                .put("razorpay_order_id", orderId)
                .put("razorpay_payment_id", paymentId)
                .put("razorpay_signature", signature);
    }

    @Test
    void validSignatureShouldPass() throws Exception {

        String signature = generateTestSignature(
                ORDER_ID,
                PAYMENT_ID
        );

        assertTrue(
                Utils.verifyPaymentSignature(
                        attributes(
                                ORDER_ID,
                                PAYMENT_ID,
                                signature
                        ),
                        TEST_SECRET
                )
        );
    }

    @Test
    void modifiedOrderIdShouldFail() throws Exception {

        String signature = generateTestSignature(
                ORDER_ID,
                PAYMENT_ID
        );

        assertFalse(
                Utils.verifyPaymentSignature(
                        attributes(
                                "order_modified",
                                PAYMENT_ID,
                                signature
                        ),
                        TEST_SECRET
                )
        );
    }

    @Test
    void modifiedPaymentIdShouldFail() throws Exception {

        String signature = generateTestSignature(
                ORDER_ID,
                PAYMENT_ID
        );

        assertFalse(
                Utils.verifyPaymentSignature(
                        attributes(
                                ORDER_ID,
                                "pay_modified",
                                signature
                        ),
                        TEST_SECRET
                )
        );
    }

    @Test
    void incorrectSecretShouldFail() throws Exception {

        String signature = generateTestSignature(
                ORDER_ID,
                PAYMENT_ID
        );

        assertFalse(
                Utils.verifyPaymentSignature(
                        attributes(
                                ORDER_ID,
                                PAYMENT_ID,
                                signature
                        ),
                        "incorrect-test-secret"
                )
        );
    }
}