package com.localworker.backend.controller;

import com.localworker.backend.service.PaymentReconciliationService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payment-reconciliation")
public class PaymentReconciliationController {

    private final PaymentReconciliationService reconciliationService;

    public PaymentReconciliationController(
            PaymentReconciliationService reconciliationService
    ) {
        this.reconciliationService = reconciliationService;
    }

    @GetMapping("/booking/{bookingId}")
    public Map<String, Object> reconcile(
            @PathVariable Long bookingId,
            Authentication authentication
    ) {
        return reconciliationService.reconcile(
                bookingId,
                authentication
        );
    }
}