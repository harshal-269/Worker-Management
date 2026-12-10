package com.localworker.backend.repository;
import com.localworker.backend.model.Payment;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
public interface PaymentRepository extends JpaRepository<Payment,Long> {
 List<Payment> findAllByOrderByUpdatedAtDesc();
 @Query("select p from Payment p, Booking b where p.bookingId=b.id and lower(b.customer.email)=lower(:email) order by p.updatedAt desc") List<Payment> forCustomer(@Param("email") String email);
 @Query("select p from Payment p, Booking b where p.bookingId=b.id and lower(b.worker.user.email)=lower(:email) order by p.updatedAt desc") List<Payment> forWorker(@Param("email") String email);
}
