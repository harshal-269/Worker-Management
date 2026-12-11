package com.localworker.backend.payment;

import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import org.json.JSONObject;
import java.util.Objects;

/** SDK boundary; intentionally not an active Spring bean. */
public final class RazorpaySdkTransport implements RazorpayTransport {
    private final RazorpayClient client;
    public RazorpaySdkTransport(RazorpayClient client) {
        this.client = Objects.requireNonNull(client);
    }
    @Override
    public JSONObject createOrder(JSONObject request) {
        Objects.requireNonNull(request);
        try { return client.orders.create(request).toJson(); }
        catch (RazorpayException e) { throw new IllegalStateException("Provider order creation failed"); }
    }
    @Override
    public JSONObject fetchOrder(String orderId) {
        requireId(orderId, "order_");
        try { return client.orders.fetch(orderId).toJson(); }
        catch (RazorpayException e) { throw new IllegalStateException("Provider order retrieval failed"); }
    }
    @Override
    public JSONObject fetchPayment(String paymentId) {
        requireId(paymentId, "pay_");
        try { return client.payments.fetch(paymentId).toJson(); }
        catch (RazorpayException e) { throw new IllegalStateException("Provider payment retrieval failed"); }
    }
    private static void requireId(String id, String prefix) {
        if (id == null || !id.startsWith(prefix) || !id.substring(prefix.length()).matches("[A-Za-z0-9]+")) {
            throw new IllegalArgumentException("Invalid provider identifier");
        }
    }
}
