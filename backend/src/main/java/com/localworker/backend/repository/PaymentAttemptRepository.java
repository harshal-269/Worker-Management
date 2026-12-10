package com.localworker.backend.repository;
import com.localworker.backend.model.PaymentAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface PaymentAttemptRepository extends JpaRepository<PaymentAttempt,String>{
 List<PaymentAttempt> findByBookingIdOrderByUpdatedAtDesc(Long bookingId);
}
