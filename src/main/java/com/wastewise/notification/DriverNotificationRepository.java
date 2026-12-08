
package com.wastewise.notification;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DriverNotificationRepository
        extends JpaRepository<DriverNotification, Long> {

    // Get notifications belonging to one user, newest first
    List<DriverNotification> findByUser_UserIdOrderByCreatedAtDesc(
            Long userId
    );

    // Get unread notifications belonging to one user
    List<DriverNotification> findByUser_UserIdAndIsReadFalseOrderByCreatedAtDesc(
            Long userId
    );

    // Count unread notifications
    long countByUser_UserIdAndIsReadFalse(Long userId);

    boolean existsByUser_UserId(Long userId);
    // Find a notification only if it belongs to the specified user
    Optional<DriverNotification> findByNotificationIdAndUser_UserId(
            Long notificationId,
            Long userId
    );
}
