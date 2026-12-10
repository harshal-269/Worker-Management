package com.localworker.backend.payment;

import org.json.JSONObject;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class RazorpayProviderAdapterTest {

    private final RazorpayTransport transport =
            new RazorpayTransport() {

                @Override
                public JSONObject createOrder(JSONObject request) {

                    assertEquals("INR",
                            request.getString("currency"));

                    assertFalse(
                            request.getBoolean("partial_payment")
                    );

                    return new JSONObject()
                            .put("id", "order_test_001")
                            .put("receipt",
                                    request.getString("receipt"))
                            .put("amount",
                                    request.getLong("amount"))
                            .put("currency", "INR")
                            .put("status", "created");
                }

                @Override
                public JSONObject fetchOrder(String orderId) {

                    return new JSONObject()
                            .put("id", "order_test_001")
                            .put("receipt", "booking_001")
                            .put("amount", 20000)
                            .put("currency", "INR")
                            .put("status", "created");
                }

                @Override
                public JSONObject fetchPayment(String paymentId) {

                    return new JSONObject()
                            .put("id", "pay_test_001")
                            .put("order_id", "order_test_001")
                            .put("amount", 20000)
                            .put("currency", "INR")
                            .put("status", "captured");
                }
            };

    private final RazorpayProviderAdapter adapter =
            new RazorpayProviderAdapter(
                    transport,
                    new GatewayPaymentValidator(),
                    new RazorpayOrderMapper(),
                    new RazorpayResponseMapper()
            );

    @Test
    void createOrderShouldReturnValidOrder() {

        var order = adapter.createOrder(
                "booking_001",
                new BigDecimal("200.00")
        );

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
    void fetchOrderShouldReturnMatchingOrder() {

        assertEquals(
                "order_test_001",
                adapter.fetchOrder(
                        "order_test_001"
                ).orderId()
        );
    }

    @Test
    void incorrectOrderIdShouldFail() {

        assertThrows(
                IllegalStateException.class,
                () -> adapter.fetchOrder("order_wrong")
        );
    }

    @Test
    void fetchPaymentShouldReturnMatchingPayment() {

        var payment = adapter.fetchPayment(
                "pay_test_001"
        );

        assertEquals("captured", payment.status());
        assertEquals(20000L, payment.amountInPaise());
    }

    @Test
    void incorrectPaymentIdShouldFail() {

        assertThrows(
                IllegalStateException.class,
                () -> adapter.fetchPayment("pay_wrong")
        );
    }

    @Test
    void invalidAmountShouldFail() {

        assertThrows(
                IllegalArgumentException.class,
                () -> adapter.createOrder(
                        "booking_001",
                        BigDecimal.ZERO
                )
        );
    }
}