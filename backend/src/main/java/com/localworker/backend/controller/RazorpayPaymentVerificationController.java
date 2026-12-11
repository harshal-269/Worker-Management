
package com.localworker.backend.controller;

import com.localworker.backend.dto.RazorpayPaymentVerificationRequest;
import com.localworker.backend.service.RazorpayCheckoutVerificationService;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/gateway-orders")
public class RazorpayPaymentVerificationController {

    private final RazorpayCheckoutVerificationService verificationService;

    public RazorpayPaymentVerificationController(
            RazorpayCheckoutVerificationService verificationService
    ) {
        this.verificationService = verificationService;
    }

    @PostMapping("/booking/{bookingId}/verify")
    public Map<String, Object> verifyPayment(
            @PathVariable Long bookingId,
            @Valid @RequestBody RazorpayPaymentVerificationRequest request,
            Authentication authentication
    ) {
        return verificationService.verify(
                bookingId,
                request,
                authentication
        );
    }
}
