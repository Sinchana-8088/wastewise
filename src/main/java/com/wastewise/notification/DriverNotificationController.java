
package com.wastewise.notification;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import org.springframework.web.server.ResponseStatusException;

import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@RestController
@RequestMapping("/api/driver-notifications")
public class DriverNotificationController {

    private final DriverNotificationService notificationService;
    private final UserRepository userRepository;

    public DriverNotificationController(
            DriverNotificationService notificationService,
            UserRepository userRepository
    ) {
        this.notificationService = notificationService;
        this.userRepository = userRepository;
    }

    // Get all notifications for the logged-in Driver
    @GetMapping
    public List<NotificationResponse> getMyNotifications(
            Authentication authentication
    ) {

        Long userId = getAuthenticatedDriverId(authentication);

        return notificationService.getMyNotifications(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get unread notifications
    @GetMapping("/unread")
    public List<NotificationResponse> getMyUnreadNotifications(
            Authentication authentication
    ) {

        Long userId = getAuthenticatedDriverId(authentication);

        return notificationService
                .getMyUnreadNotifications(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Get unread notification count
    @GetMapping("/unread-count")
    public Map<String, Long> getUnreadCount(
            Authentication authentication
    ) {

        Long userId = getAuthenticatedDriverId(authentication);

        return Map.of(
                "unreadCount",
                notificationService.getUnreadCount(userId)
        );
    }

    // Mark a notification as read
    @PatchMapping("/{notificationId}/read")
    public Map<String, String> markAsRead(
            @PathVariable Long notificationId,
            Authentication authentication
    ) {

        Long userId = getAuthenticatedDriverId(authentication);

        notificationService.markAsRead(userId, notificationId);

        return Map.of(
                "message",
                "Notification marked as read"
        );
    }

    // Resolve the logged-in Driver using the JWT-authenticated email
    private Long getAuthenticatedDriverId(
            Authentication authentication
    ) {

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        User user = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User account not found"
                ));

        if (!"DRIVER".equals(user.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Drivers can access these notifications"
            );
        }

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Driver account is inactive"
            );
        }

        return user.getUserId();
    }

    // Return safe notification fields only.
    // Never expose the complete User entity or password hash.
    private NotificationResponse toResponse(
            DriverNotification notification
    ) {

        return new NotificationResponse(
                notification.getNotificationId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getNotificationType(),
                notification.getRelatedServiceRunId(),
                notification.getIsRead(),
                notification.getCreatedAt(),
                notification.getReadAt()
        );
    }

    public record NotificationResponse(
            Long notificationId,
            String title,
            String message,
            String notificationType,
            Long relatedServiceRunId,
            Boolean isRead,
            LocalDateTime createdAt,
            LocalDateTime readAt
    ) {
    }
}
