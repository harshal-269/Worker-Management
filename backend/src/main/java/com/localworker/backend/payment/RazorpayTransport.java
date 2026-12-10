package com.localworker.backend.payment;

import org.json.JSONObject;

public interface RazorpayTransport {

    JSONObject createOrder(JSONObject request);

    JSONObject fetchOrder(String orderId);

    JSONObject fetchPayment(String paymentId);
}