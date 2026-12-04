package com.localworker.backend.repository;

import com.localworker.backend.model.Booking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @org.springframework.data.jpa.repository.Query(value = "SELECT * FROM bookings WHERE id = :id FOR UPDATE", nativeQuery = true)
    java.util.Optional<Booking> findForUpdate(@org.springframework.data.repository.query.Param("id") Long id);

    @org.springframework.data.jpa.repository.Query("select b.worker.id from Booking b where b.id = :id")
    java.util.Optional<Long> findWorkerId(@org.springframework.data.repository.query.Param("id") Long id);

    @org.springframework.data.jpa.repository.Query(value = "SELECT * FROM bookings WHERE worker_id = :workerId AND status IN (:statuses) AND scheduled_at > :lower AND scheduled_at < :upper FOR UPDATE", nativeQuery = true)
    List<Booking> findConflicts(@org.springframework.data.repository.query.Param("workerId") Long workerId,
        @org.springframework.data.repository.query.Param("statuses") java.util.Collection<String> statuses,
        @org.springframework.data.repository.query.Param("lower") java.time.LocalDateTime lower,
        @org.springframework.data.repository.query.Param("upper") java.time.LocalDateTime upper);

    long countByCustomer_IdAndIdLessThanEqual(Long customerId, Long id);
    long countByWorker_IdAndIdLessThanEqual(Long workerId, Long id);

    // Fetch bookings assigned to a specific worker
    List<Booking> findByWorker_Id(Long workerId);

    // Fetch bookings created by a specific customer
    List<Booking> findByCustomer_Id(Long customerId);
}