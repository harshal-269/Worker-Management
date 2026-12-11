package com.localworker.backend.controller;

import com.localworker.backend.service.RazorpayWebhookProcessingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/webhooks/razorpay")
public class RazorpayWebhookController {

    private final RazorpayWebhookProcessingService processingService;

    public RazorpayWebhookController(RazorpayWebhookProcessingService processingService) {
        this.processingService = processingService;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> receive(
            @RequestBody String rawBody,
            @RequestHeader(name = "X-Razorpay-Signature", required = false) String signature,
            @RequestHeader(name = "X-Razorpay-Event-Id", required = false) String eventId
    ) {
        var result = processingService.process(rawBody, signature, eventId);
        HttpStatus status = result.accepted()
                ? HttpStatus.OK
                : ("DISABLED".equals(result.status())
                    ? HttpStatus.SERVICE_UNAVAILABLE
                    : HttpStatus.BAD_REQUEST);

        return ResponseEntity.status(status).body(Map.of(
                "accepted", result.accepted(),
                "status", result.status(),
                "message", result.message()
        ));
    }
}
