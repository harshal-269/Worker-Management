package com.localworker.backend.model;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
@Entity @Table(name="payment_attempts")
public class PaymentAttempt {
 @Id public String reference;
 @Column(nullable=false) public Long bookingId;
 @Column(nullable=false,precision=14,scale=2) public BigDecimal amount;
 @Column(nullable=false) public String method;
 @Column(nullable=false) public String status;
 @Column(nullable=false) public Instant updatedAt;
 public static PaymentAttempt snapshot(Payment p){PaymentAttempt a=new PaymentAttempt();a.reference=p.reference;a.bookingId=p.bookingId;a.amount=p.amount;a.method=p.method;a.status=p.status;a.updatedAt=p.updatedAt;return a;}
}
