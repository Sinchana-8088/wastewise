
package com.wastewise.notification;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@Service
public class DriverNotificationService {

    private static final ZoneId APP_ZONE =
            ZoneId.of("Asia/Kolkata");

    private final DriverNotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public DriverNotificationService(
            DriverNotificationRepository notificationRepository,
            UserRepository userRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    // Create a notification for an active Driver account
    @Transactional
    public void createNotification(
            Long userId,
            String title,
            String message,
            String notificationType,
            Long relatedServiceRunId
    ) {

        User user = userRepository
                .findByUserIdAndRole(userId, "DRIVER")
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Driver account not found"
                ));

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            return;
        }

        DriverNotification notification = new DriverNotification();

        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setNotificationType(notificationType);
        notification.setRelatedServiceRunId(relatedServiceRunId);
        notification.setIsRead(false);

        notificationRepository.save(notification);
    }

    // Get all notifications for one Driver account
    @Transactional(readOnly = true)
    public List<DriverNotification> getMyNotifications(Long userId) {

        verifyActiveDriver(userId);

        return notificationRepository
                .findByUser_UserIdOrderByCreatedAtDesc(userId);
    }

    // Get unread notifications
    @Transactional(readOnly = true)
    public List<DriverNotification> getMyUnreadNotifications(
            Long userId
    ) {

        verifyActiveDriver(userId);

        return notificationRepository
                .findByUser_UserIdAndIsReadFalseOrderByCreatedAtDesc(
                        userId
                );
    }

    // Count unread notifications
    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {

        verifyActiveDriver(userId);

        return notificationRepository
                .countByUser_UserIdAndIsReadFalse(userId);
    }

    // Mark one of the Driver's notifications as read
    @Transactional
    public void markAsRead(Long userId, Long notificationId) {

        verifyActiveDriver(userId);

        DriverNotification notification = notificationRepository
                .findByNotificationIdAndUser_UserId(
                        notificationId,
                        userId
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Notification not found"
                ));

        if (!Boolean.TRUE.equals(notification.getIsRead())) {
            notification.setIsRead(true);
            notification.setReadAt(LocalDateTime.now(APP_ZONE));

            notificationRepository.save(notification);
        }
    }

    private void verifyActiveDriver(Long userId) {

        User user = userRepository
                .findByUserIdAndRole(userId, "DRIVER")
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Driver account not found"
                ));

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Driver account is inactive"
            );
        }
    }
}
