package com.wastewise.servicerun;

import java.time.LocalDateTime;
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

    private static final Set<String> VALID_EVENT_TYPES = Set.of(
        "VEHICLE_BREAKDOWN",
        "DRIVER_DELAY",
        "VEHICLE_DEPARTURE_DELAY",
        "OFFICE_DELAY",
        "VEHICLE_REPLACED",
        "DRIVER_REPLACED",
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

        User user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User account not found"
                ));

        Long loggedInDriverId = driverRepository.findByUserId(user.getUserId())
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

    // Get all events for a daily service run
    public List<ServiceRunEvent> getEventsByServiceRunId(Long serviceRunId) {

        if (!serviceRunRepository.existsById(serviceRunId)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Service run not found"
            );
        }

        return eventRepository
            .findByServiceRunIdOrderByReportedAtAsc(serviceRunId);
    }

    // Record a delay, breakdown or other operational event
    @Transactional
    public ServiceRunEvent createEvent(
            Long serviceRunId,
            ServiceRunEventRequest request) {

        if (request == null
                || request.eventType() == null
                || request.description() == null
                || request.description().isBlank()) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Event type and description are required"
            );
        }

        ServiceRun run = serviceRunRepository.findById(serviceRunId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Service run not found"
            ));

        String eventType = request.eventType().trim().toUpperCase();

        if (!VALID_EVENT_TYPES.contains(eventType)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid service run event type"
            );
        }

        ServiceRunEvent event = new ServiceRunEvent();

        event.setServiceRunId(serviceRunId);
        event.setEventType(eventType);
        event.setDescription(request.description().trim());
        event.setReportedAt(LocalDateTime.now());

        // Update daily run status based on the event
        if (eventType.equals("VEHICLE_BREAKDOWN")) {
            run.setRunStatus("DISRUPTED");
            serviceRunRepository.save(run);
        }

        if (eventType.equals("DRIVER_DELAY")
                || eventType.equals("VEHICLE_DEPARTURE_DELAY")
                || eventType.equals("OFFICE_DELAY")) {

            run.setRunStatus("DELAYED");
            serviceRunRepository.save(run);
        }

        return eventRepository.save(event);
    }
 // Allow a driver to report events only for their assigned service run
    @Transactional
    public ServiceRunEvent createDriverEvent(
            Long driverId,
            Long serviceRunId,
            ServiceRunEventRequest request) {
    validateDriverOwnership(driverId);

        // Verify that the service run belongs to this driver
        serviceRunRepository
            .findByServiceRunIdAndDriverId(serviceRunId, driverId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Service run not found for this driver"
            ));

        // Reuse existing event validation and recording logic
        return createEvent(serviceRunId, request);
    }
}