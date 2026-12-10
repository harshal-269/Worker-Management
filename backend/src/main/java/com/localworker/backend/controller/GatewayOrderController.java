package com.localworker.backend.controller;

import com.localworker.backend.model.GatewayOrder;
import com.localworker.backend.service.GatewayOrderService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/gateway-orders")
public class GatewayOrderController {

    private final GatewayOrderService gatewayOrderService;

    public GatewayOrderController(
            GatewayOrderService gatewayOrderService
    ) {
        this.gatewayOrderService = gatewayOrderService;
    }

    @GetMapping("/booking/{bookingId}/status")
    public Map<String, Object> getStatus(
            @PathVariable Long bookingId,
            Authentication authentication
    ) {
        return gatewayOrderService.getGatewayStatus(
                bookingId,
                authentication
        );
    }

    @GetMapping("/booking/{bookingId}")
    public List<GatewayOrder> getOrderHistory(
            @PathVariable Long bookingId,
            Authentication authentication
    ) {
        return gatewayOrderService.getOrderHistory(
                bookingId,
                authentication
        );
    }

    @GetMapping("/reference/{reference}")
    public GatewayOrder getOrder(
            @PathVariable String reference,
            Authentication authentication
    ) {
        return gatewayOrderService.getOrderByReference(
                reference,
                authentication
        );
    }
}
