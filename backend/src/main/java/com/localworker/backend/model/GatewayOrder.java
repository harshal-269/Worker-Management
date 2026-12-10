package com.localworker.backend.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "gateway_orders")
public class GatewayOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public Long bookingId;

    @Column(nullable = false, unique = true)
    public String reference;

    @Column(nullable = false)
    public String provider = "RAZORPAY";

    @Column(nullable = false, precision = 14, scale = 2)
    public BigDecimal amount;

    @Column(nullable = false, length = 3)
    public String currency = "INR";

    @Column(nullable = false)
    public String status = "DRAFT";

    @Column(nullable = false)
    public String mode = "TEST";

    @Column(unique = true)
    public String providerOrderId;

    @Column(unique = true)
    public String providerPaymentId;

    @Column(nullable = false)
    public Instant createdAt;

    @Column(nullable = false)
    public Instant updatedAt;

    @PrePersist
    public void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    public void onUpdate() {
        updatedAt = Instant.now();
    }
}