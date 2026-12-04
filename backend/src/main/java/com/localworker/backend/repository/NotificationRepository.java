
package com.localworker.backend.repository;

import com.localworker.backend.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUser_EmailOrderByCreatedAtDesc(String email);

    @org.springframework.data.jpa.repository.Modifying(clearAutomatically = true, flushAutomatically = true)
    @org.springframework.data.jpa.repository.Query("update Notification n set n.read = true where n.read = false and n.user.id in (select u.id from User u where u.email = :email)")
    int markUnreadAsRead(@org.springframework.data.repository.query.Param("email") String email);

    long countByUser_EmailAndReadFalse(String email);

    Optional<Notification> findByIdAndUser_Email(Long id, String email);

}
