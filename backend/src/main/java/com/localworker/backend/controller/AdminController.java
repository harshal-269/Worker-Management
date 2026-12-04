package com.localworker.backend.controller;

import com.localworker.backend.model.*;
import com.localworker.backend.repository.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final com.localworker.backend.service.NotificationService notificationService;
    private final UserRepository users;
    private final WorkerRepository workers;
    private final BookingRepository bookings;
    private final ReviewRepository reviews;
    private final WorkerServiceOfferingRepository offerings;
    public AdminController(UserRepository users, WorkerRepository workers, BookingRepository bookings,
                           ReviewRepository reviews, WorkerServiceOfferingRepository offerings,
                           com.localworker.backend.service.NotificationService notificationService) {
        this.notificationService = notificationService;
        this.users = users; this.workers = workers; this.bookings = bookings;
        this.reviews = reviews; this.offerings = offerings;
    }
    public record CustomerRow(Long id, String name, String email, String location, long bookings) {}
    public record WorkerRow(Long id, String name, String email, String service, String location, Double rating, String status, String approvalStatus) {}
    public record BookingRow(Long id, String customer, String worker, String service, String date, BigDecimal amount, String status) {}
    public record Overview(List<CustomerRow> customers, List<WorkerRow> workers, List<BookingRow> bookings) {}
    private static String text(String value) { return value == null || value.isBlank() ? "Not provided" : value; }
    public record ApprovalRequest(WorkerApprovalStatus status) {}
    @PutMapping("/workers/{id}/approval")
    @Transactional
    public void changeApproval(@PathVariable Long id, @RequestBody ApprovalRequest request) {
        if (request.status() == null) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, "Status required");
        var worker = workers.findForApprovalOrBooking(id).orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Worker not found"));
        if (worker.getApprovalStatus() == request.status()) return;
        worker.setApprovalStatus(request.status());
        workers.save(worker);
        notificationService.createNotification(worker.getUser(), null, "Account status updated",
            "Your worker approval status is now " + request.status().name().toLowerCase(java.util.Locale.ROOT) + ".", "WORKER_APPROVAL");
    }
    @GetMapping("/overview")
    @Transactional(readOnly = true)
    public Overview overview() {
        var allBookings = bookings.findAll();
        var counts = allBookings.stream().collect(Collectors.groupingBy(x -> x.getCustomer().getId(), Collectors.counting()));
        var customerRows = users.findAll().stream().filter(u -> u.getRole() == Role.CUSTOMER)
            .map(u -> new CustomerRow(u.getId(), text(u.getName()), text(u.getEmail()), "Not recorded", counts.getOrDefault(u.getId(), 0L))).toList();
        var workerRows = workers.findAll().stream().map(w -> new WorkerRow(w.getId(), text(w.getUser().getName()), text(w.getUser().getEmail()),
            text(offerings.findByWorker_IdAndActiveTrue(w.getId()).stream().map(o -> o.getService().getName()).collect(Collectors.joining(", "))),
            text(w.getLocation()), reviews.calculateAverageRating(w.getId()), w.isAvailable() ? "Available" : "Unavailable", w.getApprovalStatus().name())).toList();
        var bookingRows = allBookings.stream().map(x -> {
            BigDecimal amount = x.getVisitingCharge() == null ? BigDecimal.ZERO : x.getVisitingCharge();
            if (x.getBillingStatus() == BillingStatus.APPROVED) {
                amount = amount.add(x.getCharges().stream().map(BookingCharge::getAmount).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add));
            }
            String status = x.getStatus() == null ? "Unknown" : switch (x.getStatus()) {
                case PENDING -> "Pending"; case ACCEPTED -> "Accepted"; case IN_PROGRESS -> "In progress";
                case COMPLETED -> "Completed"; case REJECTED -> "Rejected"; case CANCELLED -> "Cancelled";
            };
            return new BookingRow(x.getId(), text(x.getCustomer().getName()), text(x.getWorker().getUser().getName()), text(x.getService().getName()),
                x.getScheduledAt() == null ? "Not scheduled" : x.getScheduledAt().toString().replace('T', ' '), amount, status);
        }).toList();
        return new Overview(customerRows, workerRows, bookingRows);
    }
}
