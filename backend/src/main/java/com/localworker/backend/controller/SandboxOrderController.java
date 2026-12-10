package com.localworker.backend.controller;

import com.localworker.backend.model.GatewayOrder;
import com.localworker.backend.service.SandboxOrderService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sandbox-orders")
public class SandboxOrderController {

    private final SandboxOrderService sandboxOrderService;

    public SandboxOrderController(
            SandboxOrderService sandboxOrderService
    ) {
        this.sandboxOrderService = sandboxOrderService;
    }

    @PostMapping("/booking/{bookingId}")
    public GatewayOrder createOrder(
            @PathVariable Long bookingId,
            Authentication authentication
    ) {
        return sandboxOrderService.createOrder(
                bookingId,
                authentication
        );
    }

    public record SandboxAction(String action) {}

    @PostMapping("/reference/{reference}/action")
    public GatewayOrder updateStatus(
            @PathVariable String reference,
            @RequestBody SandboxAction request,
            Authentication authentication
    ) {
        return sandboxOrderService.updateStatus(
                reference,
                request.action(),
                authentication
        );
    }
}