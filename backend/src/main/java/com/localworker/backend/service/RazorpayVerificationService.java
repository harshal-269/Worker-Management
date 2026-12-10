package com.localworker.backend.service;

import com.localworker.backend.payment.GatewayPaymentValidator;
import com.razorpay.Utils;
import org.json.JSONObject;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
public class RazorpayVerificationService {

    private final GatewayPaymentValidator validator;

    public RazorpayVerificationService(
            GatewayPaymentValidator validator
    ) {
        this.validator = validator;
    }

    public record VerificationResult(
            boolean verified,
            String message
    ) {}

    public VerificationResult verify(
            String expectedOrderId,
            BigDecimal expectedAmount,
            String expectedCurrency,
            String signature,
            String secret,
            GatewayPaymentValidator.PaymentDetails payment
    ) {

        if (payment == null ||
                expectedOrderId == null ||
                expectedOrderId.isBlank() ||
                payment.paymentId() == null ||
                payment.paymentId().isBlank() ||
                signature == null ||
                signature.isBlank() ||
                secret == null ||
                secret.isBlank()) {

            return failed("Missing verification details");
        }

        try {

            JSONObject attributes = new JSONObject();

            attributes.put(
                    "razorpay_order_id",
                    expectedOrderId
            );

            attributes.put(
                    "razorpay_payment_id",
                    payment.paymentId()
            );

            attributes.put(
                    "razorpay_signature",
                    signature
            );

            boolean validSignature =
                    Utils.verifyPaymentSignature(
                            attributes,
                            secret
                    );

            if (!validSignature) {
                return failed("Invalid payment signature");
            }

            var result = validator.validate(
                    expectedOrderId,
                    expectedAmount,
                    expectedCurrency,
                    payment
            );

            if (!result.valid()) {
                return failed(result.message());
            }

            return new VerificationResult(
                    true,
                    "Payment verification successful"
            );

        } catch (Exception exception) {

            return failed("Payment verification failed");
        }
    }

    private VerificationResult failed(String message) {

        return new VerificationResult(false, message);
    }
}