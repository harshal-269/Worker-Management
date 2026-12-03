package com.localworker.backend.dto;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
public record BookingRescheduleRequest(@NotNull LocalDateTime scheduledAt) {}
