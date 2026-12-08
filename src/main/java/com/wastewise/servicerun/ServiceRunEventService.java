
package com.wastewise.servicerun;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.wastewise.driver.DriverRepository;
import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@Service
public class ServiceRunEventService {

    private final ServiceRunEventRepository eventRepository;
    private final ServiceRunRepository serviceRunRepository;
    private final DriverRepository driverRepository;
    private final UserRepository userRepository;

    private static final ZoneId APP_ZONE =
            ZoneId.of("Asia/Kolkata");

    private static final Set<String> VALID_EVENT_TYPES = Set.of(
            "VEHICLE_BREAKDOWN",
            "DRIVER_DELAY",
            "VEHICLE_DEPARTURE_DELAY",
            "OFFICE_DELAY",
            "VEHICLE_REPLACED",
            "DRIVER_REPLACED",
            "OTHER"
    );

    private static final Set<String> DRIVER_EVENT_TYPES = Set.of(
            "VEHICLE_BREAKDOWN",
            "DRIVER_DELAY",
            "VEHICLE_DEPARTURE_DELAY",
            "OFFICE_DELAY",
            "OTHER"
    );

    public ServiceRunEventService(
            ServiceRunEventRepository eventRepository,
            ServiceRunRepository serviceRunRepository,
            DriverRepository driverRepository,
            UserRepository userRepository) {

        this.eventRepository = eventRepository;
        this.serviceRunRepository = serviceRunRepository;
        this.driverRepository = driverRepository;
        this.userRepository = userRepository;
    }

    // Verify that the logged-in user owns the supplied Driver ID.
    private void validateDriverOwnership(Long driverId) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User is not authenticated"
            );
        }

        User user = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User account not found"
                ));

        if (!"DRIVER".equals(user.getRole())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Drivers can report service run events"
            );
        }

        if (!Boolean.TRUE.equals(user.getIsActive())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Driver account is inactive"
            );
        }

        Long loggedInDriverId = driverRepository
                .findByUserId(user.getUserId())
                .map(driver -> driver.getDriverId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "No driver account is linked to this user"
                ));

        if (!loggedInDriverId.equals(driverId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot report events for another driver's service runs"
            );
        }
    }

    // Get all events for a daily service run.
    public List<ServiceRunEvent> getEventsByServiceRunId(
            Long serviceRunId) {

        if (!serviceRunRepository.existsById(serviceRunId)) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Service run not found"
            );
        }

        return eventRepository
                .findByServiceRunIdOrderByReportedAtAsc(serviceRunId);
    }

    // Validate event details before saving.
    private String validateEventRequest(
            ServiceRunEventRequest request) {

        if (request == null
                || request.eventType() == null
                || request.eventType().isBlank()
                || request.description() == null
                || request.description().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Event type and description are required"
            );
        }

        String eventType =
                request.eventType().trim().toUpperCase();

        String description = request.description().trim();

        if (!VALID_EVENT_TYPES.contains(eventType)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid service run event type"
            );
        }

        if (description.length() > 500) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Event description cannot exceed 500 characters"
            );
        }

        return eventType;
    }

    // Save the event and update run status when appropriate.
    private ServiceRunEvent saveEvent(
            Long serviceRunId,
            ServiceRun run,
            String eventType,
            String description) {

        String currentStatus = run.getRunStatus();

        boolean terminalRun =
                "COMPLETED".equals(currentStatus)
                || "CANCELLED".equals(currentStatus);

        // Do not change completed or cancelled run statuses.
        if (!terminalRun) {

            if ("VEHICLE_BREAKDOWN".equals(eventType)) {

                run.setRunStatus("DISRUPTED");

                serviceRunRepository.save(run);

            } else if (
                    "DRIVER_DELAY".equals(eventType)
                    || "VEHICLE_DEPARTURE_DELAY".equals(eventType)
                    || "OFFICE_DELAY".equals(eventType)) {

                run.setRunStatus("DELAYED");

                serviceRunRepository.save(run);
            }
        }

        ServiceRunEvent event = new ServiceRunEvent();

        event.setServiceRunId(serviceRunId);
        event.setEventType(eventType);
        event.setDescription(description);
        event.setReportedAt(LocalDateTime.now(APP_ZONE));

        return eventRepository.save(event);
    }

    // Admin records an operational event.
    @Transactional
    public ServiceRunEvent createEvent(
            Long serviceRunId,
            ServiceRunEventRequest request) {

        String eventType = validateEventRequest(request);

        ServiceRun run = serviceRunRepository
                .findById(serviceRunId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Service run not found"
                ));

        return saveEvent(
                serviceRunId,
                run,
                eventType,
                request.description().trim()
        );
    }

    // Driver reports an event only for their assigned service run.
    @Transactional
    public ServiceRunEvent createDriverEvent(
            Long driverId,
            Long serviceRunId,
            ServiceRunEventRequest request) {

        validateDriverOwnership(driverId);

        String eventType = validateEventRequest(request);

        // Drivers cannot record Admin assignment replacement events.
        if (!DRIVER_EVENT_TYPES.contains(eventType)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Drivers cannot report assignment replacement events"
            );
        }

        ServiceRun run = serviceRunRepository
                .findByServiceRunIdAndDriverId(
                        serviceRunId,
                        driverId
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Service run not found for this driver"
                ));

        return saveEvent(
                serviceRunId,
                run,
                eventType,
                request.description().trim()
        );
    }
}
