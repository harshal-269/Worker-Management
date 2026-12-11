package com.localworker.backend.service;

import com.localworker.backend.model.*;
import com.localworker.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

@Service
public class PaymentService {

 private final BookingRepository bookings;
 private final PaymentRepository payments;
 private final PaymentAttemptRepository attempts;
 private final GatewayOrderRepository gatewayOrders;

 public PaymentService(
         BookingRepository bookings,
         PaymentRepository payments,
         PaymentAttemptRepository attempts,
         GatewayOrderRepository gatewayOrders
 ) {
  this.bookings = bookings;
  this.payments = payments;
  this.attempts = attempts;
  this.gatewayOrders = gatewayOrders;
 }

 // ================= AUTHORIZATION =================

 private boolean role(Authentication a, String r) {
  return a != null &&
          a.isAuthenticated() &&
          a.getAuthorities()
                  .stream()
                  .anyMatch(x ->
                          x.getAuthority().equals("ROLE_" + r)
                  );
 }

 private boolean customer(Authentication a, Booking b) {
  return role(a, "CUSTOMER") &&
          a.getName().equalsIgnoreCase(
                  b.getCustomer().getEmail()
          );
 }

 private boolean worker(Authentication a, Booking b) {
  return role(a, "WORKER") &&
          a.getName().equalsIgnoreCase(
                  b.getWorker().getUser().getEmail()
          );
 }

 private ResponseStatusException denied() {
  return new ResponseStatusException(
          HttpStatus.FORBIDDEN
  );
 }

 private ResponseStatusException conflict() {
  return new ResponseStatusException(
          HttpStatus.CONFLICT,
          "Invalid payment transition"
  );
 }

 // ================= BOOKING VALIDATION =================

 private Booking booking(Long id, boolean lock) {

  return (lock
          ? bookings.findForUpdate(id)
          : bookings.findById(id))
          .orElseThrow(() ->
                  new ResponseStatusException(
                          HttpStatus.NOT_FOUND,
                          "Booking not found"
                  )
          );
 }

 // ================= CROSS-PAYMENT PROTECTION =================

 private void ensureNoActiveSandboxOrder(Long bookingId) {

  boolean activeOrder = gatewayOrders
          .findFirstByBookingIdAndModeAndStatusOrderByCreatedAtDesc(
                  bookingId,
                  "SANDBOX",
                  "CREATED"
          )
          .isPresent();

  if (activeOrder) {
   throw new ResponseStatusException(
           HttpStatus.CONFLICT,
           "Cancel the active sandbox order before starting another payment"
   );
  }
 }

 // Match the database DECIMAL(14,2) constraint without rounding.
 private BigDecimal invoiceAmount(Booking b) {
  BigDecimal total = Optional.ofNullable(b.getVisitingCharge()).orElse(BigDecimal.ZERO);
  if (total.signum() < 0 || b.getCharges() == null) throw conflict();
  for (BookingCharge charge : b.getCharges()) {
   if (charge == null || charge.getAmount() == null || charge.getAmount().signum() < 0) {
    throw conflict();
   }
   total = total.add(charge.getAmount());
  }
  try {
   total = total.setScale(2, java.math.RoundingMode.UNNECESSARY);
  } catch (ArithmeticException ex) {
   throw conflict();
  }
  if (total.signum() < 0 || total.precision() > 14) throw conflict();
  return total;
 }

 private void ensureCurrentAmount(Payment p, Booking b) {
  if (p.amount == null || p.amount.compareTo(invoiceAmount(b)) != 0) {
   throw new ResponseStatusException(HttpStatus.CONFLICT, "Invoice amount changed; cancel and restart the pending payment");
  }
 }

 // ================= GET PAYMENT =================

 @Transactional(readOnly = true)
 public Map<String, Object> get(
         Long id,
         Authentication a
 ) {

  Booking b = booking(id, false);

  if (!customer(a, b) &&
          !worker(a, b) &&
          !role(a, "ADMIN")) {

   throw denied();
  }

  return payments.findById(id)
          .<Map<String, Object>>map(
                  p -> Map.of("payment", p)
          )
          .orElse(Map.of());
 }

 // ================= PAYMENT HISTORY =================

 @Transactional(readOnly = true)
 public List<Payment> history(Authentication a) {

  if (role(a, "ADMIN")) {
   return payments.findAllByOrderByUpdatedAtDesc();
  }

  if (role(a, "CUSTOMER")) {
   return payments.forCustomer(a.getName());
  }

  if (role(a, "WORKER")) {
   return payments.forWorker(a.getName());
  }

  return List.of();
 }

 // ================= GATEWAY STATUS =================

 @Transactional(readOnly = true)
 public Map<String, Object> gatewayStatus(
         Long id,
         Authentication a
 ) {

  Booking b = booking(id, false);

  if (!customer(a, b) &&
          !worker(a, b) &&
          !role(a, "ADMIN")) {

   throw denied();
  }

  return Map.of(
          "provider", "RAZORPAY",
          "enabled", false,
          "mode", "DISABLED",
          "reason",
          "Gateway activation requires authorized merchant review"
  );
 }

 // ================= PAYMENT ATTEMPTS =================

 public record Action(
         String action,
         String reference
 ) {}

 @Transactional(readOnly = true)
 public List<PaymentAttempt> previous(
         Long id,
         Authentication a
 ) {

  get(id, a);

  return attempts
          .findByBookingIdOrderByUpdatedAtDesc(id);
 }

 // ================= PAYMENT PROCESSING =================

 @Transactional
 public Payment change(
         Long id,
         Action request,
         Authentication a
 ) {

  // Acquire booking transaction lock.
  Booking b = booking(id, true);

  boolean c = customer(a, b);
  boolean w = worker(a, b);

  if (!c && !w) {
   throw denied();
  }

  if (b.getStatus() != BookingStatus.COMPLETED ||
          b.getBillingStatus() != BillingStatus.APPROVED) {

   throw conflict();
  }

  Payment p = payments.findById(id)
          .orElse(null);

  String action = request == null
          ? null
          : request.action();

  if (action == null) {
   throw conflict();
  }

  // Preserve completed payment records.
  if (p != null && "PAID".equals(p.status)) {
   return p;
  }

  // ================= START PAYMENT =================

  if (c && (
          action.equals("START_DEMO") ||
                  action.equals("START_CASH")
  )) {

   // Prevent conflicting sandbox and payment orders.
   ensureNoActiveSandboxOrder(id);

   String method = action.equals("START_DEMO")
           ? "DEMO_UPI"
           : "CASH";

   // Reuse an existing pending payment.
   if (p != null && "PENDING".equals(p.status)) {

    if (Objects.equals(p.method, method)) {
     ensureCurrentAmount(p, b);
     return p;
    }

    throw conflict();
   }

   // Validate the current invoice before archiving or replacing a record.
   BigDecimal amount = invoiceAmount(b);
   if (p != null) {
    attempts.save(PaymentAttempt.snapshot(p));
   }
   p = new Payment();
   p.bookingId = id;
   p.amount = amount;

   p.method = method;
   p.status = "PENDING";
   p.reference = UUID.randomUUID().toString();

  } else {

   // ================= PAYMENT TRANSITIONS =================

   if (p == null ||
           !"PENDING".equals(p.status) ||
           !Objects.equals(
                   p.reference,
                   request.reference()
           )) {

    throw conflict();
   }

   if (c &&
           "DEMO_UPI".equals(p.method) &&
           action.equals("DEMO_SUCCESS")) {

    ensureCurrentAmount(p, b);
    p.status = "PAID";

   } else if (c && action.equals("CANCEL")) {

    p.status = "CANCELLED";

   } else if (c &&
           "DEMO_UPI".equals(p.method) &&
           action.equals("DEMO_FAIL")) {

    p.status = "FAILED";

   } else if (w &&
           "CASH".equals(p.method) &&
           action.equals("CONFIRM_CASH")) {

    ensureCurrentAmount(p, b);
    p.status = "PAID";

   } else {

    throw conflict();
   }
  }

  // ================= SAVE PAYMENT =================

  p.updatedAt = Instant.now();

  return payments.save(p);
 }
}