package com.localworker.backend.service;
import java.time.*;
public final class BookingSchedulePolicy {
    public static final int SLOT_MINUTES = 60;
    private BookingSchedulePolicy() {}
    public static LocalDateTime now() { return LocalDateTime.now(ZoneId.of("Asia/Kolkata")); }
    public static void validate(LocalDateTime time, LocalDateTime now) {
        if (time == null || !time.isAfter(now)) throw new IllegalStateException("Choose a future appointment time (IST).");
    }
    public static boolean overlaps(LocalDateTime a, LocalDateTime b) {
        return a.isBefore(b.plusMinutes(SLOT_MINUTES)) && b.isBefore(a.plusMinutes(SLOT_MINUTES));
    }
}
