package com.localworker.backend.payment;

import com.localworker.backend.repository.*;
import com.localworker.backend.service.*;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class GatewayEventProcessingServiceTest {

    private final GatewayEventProcessingService service =
            new GatewayEventProcessingService(
                    null,
                    null,
                    null,
                    null,
                    new RazorpayWebhookVerificationService(
                            new RazorpayWebhookVerifier(),
                            new RazorpayWebhookParser(
                                    new RazorpayResponseMapper()
                            )
                    ),
                    new GatewayReconciliationValidator(
                            new GatewayPaymentValidator()
                    )
            );

    @Test
    void invalidSignatureShouldBeRejectedBeforeDatabaseAccess() {

        var result = service.processOffline(
                "{}",
                "invalid-signature",
                "offline-test-secret"
        );

        assertFalse(result.accepted());
        assertEquals("REJECTED", result.status());
    }

    @Test
    void missingPayloadShouldBeRejected() {

        var result = service.processOffline(
                null,
                "signature",
                "offline-test-secret"
        );

        assertFalse(result.accepted());
    }

    @Test
    void missingSecretShouldBeRejected() {

        var result = service.processOffline(
                "{}",
                "signature",
                null
        );

        assertFalse(result.accepted());
    }
}