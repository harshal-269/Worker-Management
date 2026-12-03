package com.localworker.backend.repository;

import com.localworker.backend.model.Worker;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface WorkerRepository extends JpaRepository<Worker, Long> {

    // Search workers by their user's name
    @Query("""
            SELECT w FROM Worker w
            JOIN w.user u
            WHERE (w.approvalStatus IS NULL OR w.approvalStatus = com.localworker.backend.model.WorkerApprovalStatus.APPROVED) AND LOWER(u.name) LIKE LOWER(CONCAT('%', :name, '%'))
            """)
    Page<Worker> searchByName(
            @Param("name") String name,
            Pageable pageable
    );

    @Query("SELECT w FROM Worker w WHERE w.approvalStatus IS NULL OR w.approvalStatus = com.localworker.backend.model.WorkerApprovalStatus.APPROVED")
    java.util.List<Worker> findDiscoverable();

    // Filter workers by location
    @Query("SELECT w FROM Worker w WHERE (w.approvalStatus IS NULL OR w.approvalStatus = com.localworker.backend.model.WorkerApprovalStatus.APPROVED) AND LOWER(w.location) LIKE LOWER(CONCAT('%', :location, '%'))")
    Page<Worker> findByLocationContainingIgnoreCase(
            @Param("location") String location,
            Pageable pageable
    );

    // Filter workers by minimum experience
    @Query("SELECT w FROM Worker w WHERE (w.approvalStatus IS NULL OR w.approvalStatus = com.localworker.backend.model.WorkerApprovalStatus.APPROVED) AND w.experience >= :experience")
    Page<Worker> findByExperienceGreaterThanEqual(
            @Param("experience") int experience,
            Pageable pageable
    );

    // Filter workers by availability
    @Query("SELECT w FROM Worker w WHERE (w.approvalStatus IS NULL OR w.approvalStatus = com.localworker.backend.model.WorkerApprovalStatus.APPROVED) AND w.available = :available")
    Page<Worker> findByAvailable(
            @Param("available") boolean available,
            Pageable pageable
    );

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT w FROM Worker w WHERE w.id = :id")
    Optional<Worker> findForApprovalOrBooking(@Param("id") Long id);

    Optional<Worker> findByUser_Email(String email);
}