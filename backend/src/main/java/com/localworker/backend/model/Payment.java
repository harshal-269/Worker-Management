package com.localworker.backend.model;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
@Entity @Table(name="payments")
public class Payment {
 @Id public Long bookingId;
 @Column(nullable=false,precision=14,scale=2) public BigDecimal amount;
 @Column(nullable=false) public String method;
 @Column(nullable=false) public String status;
 @Column(nullable=false,unique=true) public String reference;
 @Column(nullable=false) public Instant updatedAt;
}
