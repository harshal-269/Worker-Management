package com.localworker.backend.payment;

import org.json.JSONObject;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RazorpayResponseMapperTest {

    private final RazorpayResponseMapper mapper =
            new RazorpayResponseMapper();

    private JSONObject validResponse() {

        return new JSONObject()
                .put("id", "pay_test_001")
                .put("order_id", "order_test_001")
                .put("amount", 20000)
                .put("currency", "INR")
                .put("status", "captured");
    }

    @Test
    void validResponseShouldBeMapped() {

        var payment = mapper.mapPayment(validResponse());

        assertEquals("pay_test_001", payment.paymentId());
        assertEquals("order_test_001", payment.orderId());
        assertEquals(20000L, payment.amountInPaise());
        assertEquals("INR", payment.currency());
        assertEquals("captured", payment.status());
    }

    @Test
    void missingPaymentIdShouldFail() {

        JSONObject response = validResponse();
        response.remove("id");

        assertThrows(
                RuntimeException.class,
                () -> mapper.mapPayment(response)
        );
    }

    @Test
    void missingOrderIdShouldFail() {

        JSONObject response = validResponse();
        response.remove("order_id");

        assertThrows(
                RuntimeException.class,
                () -> mapper.mapPayment(response)
        );
    }

    @Test
    void negativeAmountShouldFail() {

        JSONObject response = validResponse();
        response.put("amount", -20000);

        assertThrows(
                IllegalArgumentException.class,
                () -> mapper.mapPayment(response)
        );
    }

    @Test
    void fractionalAmountShouldFail() {

        JSONObject response = validResponse();
        response.put("amount", 20000.50);

        assertThrows(
                ArithmeticException.class,
                () -> mapper.mapPayment(response)
        );
    }

    @Test
    void blankCurrencyShouldFail() {

        JSONObject response = validResponse();
        response.put("currency", "");

        assertThrows(
                IllegalArgumentException.class,
                () -> mapper.mapPayment(response)
        );
    }

    @Test
    void nullResponseShouldFail() {

        assertThrows(
                IllegalArgumentException.class,
                () -> mapper.mapPayment(null)
        );
    }

    @Test
    void stringAmountShouldFail() {

        JSONObject response = validResponse();
        response.put("amount", "20000");

        assertThrows(
                IllegalArgumentException.class,
                () -> mapper.mapPayment(response)
        );
    }
}