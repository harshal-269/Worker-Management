package com.localworker.backend.payment;

import com.localworker.backend.service.RazorpayVerificationService;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

class RazorpayVerificationServiceTest {

    private static final String SECRET =
            "localworker-offline-test-secret";

    private static final String ORDER_ID =
            "order_test_001";

    private static final String PAYMENT_ID =
            "pay_test_001";

    private final RazorpayVerificationService service =
            new RazorpayVerificationService(
                    new GatewayPaymentValidator()
            );

    private String signature() throws Exception {

        Mac mac = Mac.getInstance("HmacSHA256");

        mac.init(new SecretKeySpec(
                SECRET.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"
        ));

        return HexFormat.of().formatHex(
                mac.doFinal(
                        (ORDER_ID + "|" + PAYMENT_ID)
                                .getBytes(StandardCharsets.UTF_8)
                )
        );
    }

    private RazorpayVerificationService.VerificationResult verify(
            String orderId,
            long amount,
            String currency,
            String status,
            String signature
    ) {

        return service.verify(
                ORDER_ID,
                new BigDecimal("200.00"),
                "INR",
                signature,
                SECRET,
                new GatewayPaymentValidator.PaymentDetails(
                        orderId,
                        PAYMENT_ID,
                        amount,
                        currency,
                        status
                )
        );
    }

    @Test
    void validPaymentShouldPass() throws Exception {

        assertTrue(verify(
                ORDER_ID,
                20000,
                "INR",
                "captured",
                signature()
        ).verified());
    }

    @Test
    void invalidSignatureShouldFail() {

        assertFalse(verify(
                ORDER_ID,
                20000,
                "INR",
                "captured",
                "invalid_signature"
        ).verified());
    }

    @Test
    void incorrectAmountShouldFail() throws Exception {

        assertFalse(verify(
                ORDER_ID,
                10000,
                "INR",
                "captured",
                signature()
        ).verified());
    }

    @Test
    void incorrectOrderShouldFail() throws Exception {

        assertFalse(verify(
                "order_wrong",
                20000,
                "INR",
                "captured",
                signature()
        ).verified());
    }

    @Test
    void incorrectCurrencyShouldFail() throws Exception {

        assertFalse(verify(
                ORDER_ID,
                20000,
                "USD",
                "captured",
                signature()
        ).verified());
    }

    @Test
    void uncapturedPaymentShouldFail() throws Exception {

        assertFalse(verify(
                ORDER_ID,
                20000,
                "INR",
                "authorized",
                signature()
        ).verified());
    }

    @Test
    void missingSignatureShouldFail() {

        assertFalse(verify(
                ORDER_ID,
                20000,
                "INR",
                "captured",
                null
        ).verified());
    }
}