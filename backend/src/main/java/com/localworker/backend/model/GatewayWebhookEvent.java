package com.localworker.backend.model;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "gateway_webhook_events")
public class GatewayWebhookEvent {

    @Id
    @Column(length = 150)
    public String eventId;

    @Column(nullable = false)
    public String provider;

    @Column(nullable = false)
    public String eventType;

    @Column(nullable = false)
    public String status;

    @Column(nullable = false)
    public Instant receivedAt;

    @PrePersist
    public void onCreate() {

        if (receivedAt == null) {
            receivedAt = Instant.now();
        }
    }
}