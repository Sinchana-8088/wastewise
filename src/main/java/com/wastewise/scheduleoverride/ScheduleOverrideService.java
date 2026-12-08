
package com.wastewise.scheduleoverride;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.driver.Driver;
import com.wastewise.driver.DriverRepository;
import com.wastewise.notification.DriverNotificationService;
import com.wastewise.route.Route;
import com.wastewise.route.RouteRepository;
import com.wastewise.schedule.Schedule;
import com.wastewise.schedule.ScheduleRepository;
import com.wastewise.servicerun.ServiceRun;
import com.wastewise.servicerun.ServiceRunEvent;
import com.wastewise.servicerun.ServiceRunEventRepository;
import com.wastewise.servicerun.ServiceRunRepository;
import com.wastewise.vehicle.VehicleRepository;

@Service
public class ScheduleOverrideService {

    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    private final ScheduleOverrideRepository overrideRepository;
    private final ScheduleRepository scheduleRepository;
    private final RouteRepository routeRepository;
    private final DriverRepository driverRepository;
    private final VehicleRepository vehicleRepository;
    private final ServiceRunRepository serviceRunRepository;
    private final ServiceRunEventRepository eventRepository;
    private final DriverNotificationService notificationService;

    public ScheduleOverrideService(
            ScheduleOverrideRepository overrideRepository,
            ScheduleRepository scheduleRepository,
            RouteRepository routeRepository,
            DriverRepository driverRepository,
            VehicleRepository vehicleRepository,
            ServiceRunRepository serviceRunRepository,
            ServiceRunEventRepository eventRepository,
            DriverNotificationService notificationService) {

        this.overrideRepository = overrideRepository;
        this.scheduleRepository = scheduleRepository;
        this.routeRepository = routeRepository;
        this.driverRepository = driverRepository;
        this.vehicleRepository = vehicleRepository;
        this.serviceRunRepository = serviceRunRepository;
        this.eventRepository = eventRepository;
        this.notificationService = notificationService;
    }

    // Create a date-specific schedule override.
    @Transactional
    public ScheduleOverride createOverride(ScheduleOverrideRequest request) {

        validateRequest(request);

        if (request.routeId() == null || request.serviceDate() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Route ID and service date are required");
        }

        validateServiceDate(request.serviceDate());

        Route route = getActiveRoute(request.routeId());

        Schedule schedule = getActiveSchedule(
                route.getRouteId(),
                request.serviceDate());

        if (overrideRepository.existsByRouteIdAndServiceDate(
                route.getRouteId(), request.serviceDate())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An override already exists for this route and date");
        }

        validateAssignments(request.driverId(), request.vehicleId());

        ServiceRun existingRun = serviceRunRepository
                .findByScheduleIdAndServiceDate(
                        schedule.getScheduleId(),
                        request.serviceDate())
                .orElse(null);

        Long oldDriverId = existingRun != null
                ? existingRun.getDriverId()
                : route.getDriverId();

        Long oldVehicleId = existingRun != null
                ? existingRun.getVehicleId()
                : route.getVehicleId();

        Long newDriverId = request.driverId() != null
                ? request.driverId()
                : route.getDriverId() != null
                        ? route.getDriverId()
                        : oldDriverId;

        Long newVehicleId = request.vehicleId() != null
                ? request.vehicleId()
                : route.getVehicleId() != null
                        ? route.getVehicleId()
                        : oldVehicleId;

        boolean cancelled = Boolean.TRUE.equals(request.isCancelled());

        validateEffectiveAssignments(
                newDriverId,
                newVehicleId,
                cancelled);

        ScheduleOverride override = new ScheduleOverride();

        override.setScheduleId(schedule.getScheduleId());
        override.setRouteId(route.getRouteId());
        override.setServiceDate(request.serviceDate());
        override.setStartTime(request.startTime());
        override.setDriverId(request.driverId());
        override.setVehicleId(request.vehicleId());
        override.setCancelled(cancelled);
        override.setDescription(request.description());

        override = overrideRepository.save(override);

        // Apply the override to an existing daily run, if present.
        applyOverrideToExistingRun(override, route, schedule);

        Long serviceRunId = findServiceRunId(
                schedule.getScheduleId(),
                override.getServiceDate());

        // Notify the previous and newly assigned Drivers.
        notifyDriverReassignment(
                oldDriverId,
                newDriverId,
                override.getServiceDate(),
                serviceRunId);

        // Notify the current Driver about other schedule changes.
        if (newDriverId != null) {

            String date = override.getServiceDate().toString();

            if (override.isCancelled()) {

                notifyDriver(
                        newDriverId,
                        "Collection cancelled",
                        "Your collection run scheduled for " + date
                                + " has been cancelled.",
                        "COLLECTION_CANCELLED",
                        serviceRunId);

            } else if (override.getStartTime() != null
                    || override.getVehicleId() != null) {

                notifyDriver(
                        newDriverId,
                        "Collection schedule updated",
                        "Your collection schedule, timing or vehicle for "
                                + date + " has been updated.",
                        "SCHEDULE_UPDATED",
                        serviceRunId);
            }
        }

        return override;
    }

    // Update an existing date-specific override.
    @Transactional
    public ScheduleOverride updateOverride(
            Long overrideId,
            ScheduleOverrideRequest request) {

        validateRequest(request);

        ScheduleOverride override = getOverrideById(overrideId);

        if (request.routeId() != null
                && !request.routeId().equals(override.getRouteId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "An override cannot be moved to another route");
        }

        if (request.serviceDate() != null
                && !request.serviceDate().equals(override.getServiceDate())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "An override cannot be moved to another date");
        }

        validateServiceDate(override.getServiceDate());

        Route route = getActiveRoute(override.getRouteId());

        Schedule schedule = scheduleRepository.findById(override.getScheduleId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Weekly schedule not found"));

        if (!schedule.isActive()
                || !schedule.getRouteId().equals(route.getRouteId())
                || !schedule.getWeekday().equals(
                        override.getServiceDate().getDayOfWeek().name())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The original weekly schedule is no longer active or does not match the service date");
        }

        ServiceRun existingRun = serviceRunRepository
                .findByScheduleIdAndServiceDate(
                        schedule.getScheduleId(),
                        override.getServiceDate())
                .orElse(null);

        // Capture the effective assignments before changing the override.
        Long oldDriverId = override.getDriverId() != null
                ? override.getDriverId()
                : route.getDriverId() != null
                        ? route.getDriverId()
                        : existingRun != null ? existingRun.getDriverId() : null;

        Long oldVehicleId = override.getVehicleId() != null
                ? override.getVehicleId()
                : route.getVehicleId() != null
                        ? route.getVehicleId()
                        : existingRun != null ? existingRun.getVehicleId() : null;

        LocalTime oldStartTime = override.getStartTime() != null
                ? override.getStartTime()
                : schedule.getStartTime();

        boolean wasCancelled = override.isCancelled();

        // Preserve existing values when a field is not supplied.
        if (request.startTime() != null) {
            override.setStartTime(request.startTime());
        }

        if (request.driverId() != null) {
            override.setDriverId(request.driverId());
        }

        if (request.vehicleId() != null) {
            override.setVehicleId(request.vehicleId());
        }

        if (request.isCancelled() != null) {
            override.setCancelled(request.isCancelled());
        }

        if (request.description() != null) {
            override.setDescription(request.description());
        }

        validateAssignments(
                request.driverId(),
                request.vehicleId());

        Long newDriverId = override.getDriverId() != null
                ? override.getDriverId()
                : route.getDriverId() != null
                        ? route.getDriverId()
                        : existingRun != null ? existingRun.getDriverId() : null;

        Long newVehicleId = override.getVehicleId() != null
                ? override.getVehicleId()
                : route.getVehicleId() != null
                        ? route.getVehicleId()
                        : existingRun != null ? existingRun.getVehicleId() : null;

        LocalTime newStartTime = override.getStartTime() != null
                ? override.getStartTime()
                : schedule.getStartTime();

        boolean vehicleChanged = !Objects.equals(oldVehicleId, newVehicleId);
        boolean timeChanged = !Objects.equals(oldStartTime, newStartTime);
        boolean cancellationChanged = wasCancelled != override.isCancelled();

        validateEffectiveAssignments(
                newDriverId,
                newVehicleId,
                override.isCancelled());

        override = overrideRepository.save(override);

        // Apply the updated override to an existing daily run.
        applyOverrideToExistingRun(override, route, schedule);

        Long serviceRunId = findServiceRunId(
                schedule.getScheduleId(),
                override.getServiceDate());

        // Notify Drivers when their assignments change.
        notifyDriverReassignment(
                oldDriverId,
                newDriverId,
                override.getServiceDate(),
                serviceRunId);

        // Notify the current Driver about schedule changes.
        if (newDriverId != null) {

            String date = override.getServiceDate().toString();

            if (cancellationChanged && override.isCancelled()) {

                notifyDriver(
                        newDriverId,
                        "Collection cancelled",
                        "Your collection run scheduled for " + date
                                + " has been cancelled.",
                        "COLLECTION_CANCELLED",
                        serviceRunId);

            } else if (cancellationChanged && !override.isCancelled()) {

                notifyDriver(
                        newDriverId,
                        "Collection restored",
                        "Your collection run scheduled for " + date
                                + " has been restored.",
                        "SCHEDULE_UPDATED",
                        serviceRunId);

            } else if (!override.isCancelled()
                    && (timeChanged || vehicleChanged)) {

                notifyDriver(
                        newDriverId,
                        "Collection schedule updated",
                        "Your collection schedule, timing or vehicle for "
                                + date + " has been updated.",
                        "SCHEDULE_UPDATED",
                        serviceRunId);
            }
        }

        return override;
    }

    // Get one override.
    public ScheduleOverride getOverrideById(Long overrideId) {

        return overrideRepository.findById(overrideId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Schedule override not found"));
    }

    // Get overrides for a particular date.
    public List<ScheduleOverride> getOverridesByDate(LocalDate serviceDate) {

        if (serviceDate == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Service date is required");
        }

        return overrideRepository.findByServiceDateOrderByRouteIdAsc(serviceDate);
    }

    // Get overrides for a particular route.
    public List<ScheduleOverride> getOverridesByRoute(Long routeId) {

        if (routeId == null || !routeRepository.existsById(routeId)) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Route not found");
        }

        return overrideRepository.findByRouteIdOrderByServiceDateDesc(routeId);
    }

    // Delete an override and restore the original schedule.
    @Transactional
    public void deleteOverride(Long overrideId) {

        ScheduleOverride override = getOverrideById(overrideId);

        validateServiceDate(override.getServiceDate());

        Route route = getActiveRoute(override.getRouteId());

        Schedule schedule = scheduleRepository.findById(override.getScheduleId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Weekly schedule not found"));

        ServiceRun existingRun = serviceRunRepository
                .findByScheduleIdAndServiceDate(
                        override.getScheduleId(),
                        override.getServiceDate())
                .orElse(null);

        Long oldDriverId = existingRun != null
                ? existingRun.getDriverId()
                : override.getDriverId() != null
                        ? override.getDriverId()
                        : route.getDriverId();

        Long restoredDriverId = route.getDriverId();

        boolean scheduleWasChanged =
                override.getStartTime() != null
                || override.getVehicleId() != null
                || override.isCancelled();

        if (existingRun != null) {

            ServiceRun run = existingRun;

            String status = run.getRunStatus();

            if ("IN_PROGRESS".equals(status)
                    || "COMPLETED".equals(status)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cannot delete an override for a run that has started or completed");
            }

            Long oldRunDriverId = run.getDriverId();
            Long oldVehicleId = run.getVehicleId();

            // Restore the original weekly schedule and route assignments.
            run.setPlannedStartTime(schedule.getStartTime());
            run.setDriverId(route.getDriverId());
            run.setVehicleId(route.getVehicleId());

            boolean originalAssignmentAvailable =
                    isOriginalAssignmentAvailable(route);

            // Restore only cancellations caused by this override.
            if (run.isCancelledByOverride()
                    && "CANCELLED".equals(status)) {

                run.setCancelledByOverride(false);

                run.setRunStatus(
                        originalAssignmentAvailable ? "READY" : "DISRUPTED");

            } else if (!originalAssignmentAvailable
                    && !"CANCELLED".equals(status)) {

                // Do not leave a READY run with an unavailable assignment.
                run.setRunStatus("DISRUPTED");
            }

            serviceRunRepository.save(run);

            if (!Objects.equals(oldRunDriverId, run.getDriverId())) {

                saveEvent(
                        run.getServiceRunId(),
                        "DRIVER_REPLACED",
                        "Original route Driver restored after deleting schedule override");
            }

            if (!Objects.equals(oldVehicleId, run.getVehicleId())) {

                saveEvent(
                        run.getServiceRunId(),
                        "VEHICLE_REPLACED",
                        "Original route Vehicle restored after deleting schedule override");
            }

            saveEvent(
                    run.getServiceRunId(),
                    "OTHER",
                    "Date-specific schedule override deleted; original schedule restored");
        }

        // Delete the override after restoring the daily run.
        overrideRepository.delete(override);

        Long serviceRunId = findServiceRunId(
                schedule.getScheduleId(),
                override.getServiceDate());

        // Notify the previous and restored Drivers.
        notifyDriverReassignment(
                oldDriverId,
                restoredDriverId,
                override.getServiceDate(),
                serviceRunId);

        // Notify the restored Driver about the original schedule.
        if (scheduleWasChanged
                && restoredDriverId != null
                && Objects.equals(oldDriverId, restoredDriverId)) {

            notifyDriver(
                    restoredDriverId,
                    "Collection schedule restored",
                    "The original collection schedule for "
                            + override.getServiceDate()
                            + " has been restored.",
                    "SCHEDULE_UPDATED",
                    serviceRunId);
        }
    }

    // Apply an override to an existing daily run.
    private void applyOverrideToExistingRun(
            ScheduleOverride override,
            Route route,
            Schedule schedule) {

        serviceRunRepository.findByScheduleIdAndServiceDate(
                schedule.getScheduleId(),
                override.getServiceDate())
                .ifPresent(run -> {

                    String status = run.getRunStatus();

                    if ("IN_PROGRESS".equals(status)
                            || "COMPLETED".equals(status)) {

                        throw new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Cannot change an override after the service run has started or completed");
                    }

                    Long oldDriverId = run.getDriverId();
                    Long oldVehicleId = run.getVehicleId();

                    // Resolve the final Driver.
                    Long finalDriverId = override.getDriverId() != null
                            ? override.getDriverId()
                            : route.getDriverId() != null
                                    ? route.getDriverId()
                                    : oldDriverId;

                    // Resolve the final Vehicle.
                    Long finalVehicleId = override.getVehicleId() != null
                            ? override.getVehicleId()
                            : route.getVehicleId() != null
                                    ? route.getVehicleId()
                                    : oldVehicleId;

                    validateEffectiveAssignments(
                            finalDriverId,
                            finalVehicleId,
                            override.isCancelled());

                    // Apply the collection time.
                    run.setPlannedStartTime(
                            override.getStartTime() != null
                                    ? override.getStartTime()
                                    : schedule.getStartTime());

                    run.setDriverId(finalDriverId);
                    run.setVehicleId(finalVehicleId);

                    // Track whether the override caused the cancellation.
                    if (override.isCancelled()) {

                        if (!"CANCELLED".equals(status)) {
                            run.setCancelledByOverride(true);
                        }

                        run.setRunStatus("CANCELLED");

                    } else if ("CANCELLED".equals(status)
                            && run.isCancelledByOverride()) {

                        // Restore only cancellations caused by this override.
                        run.setCancelledByOverride(false);
                        run.setRunStatus("READY");
                    }

                    serviceRunRepository.save(run);

                    // Record Driver replacement.
                    if (!Objects.equals(oldDriverId, finalDriverId)) {

                        saveEvent(
                                run.getServiceRunId(),
                                "DRIVER_REPLACED",
                                "Driver changed from ID " + oldDriverId
                                        + " to ID " + finalDriverId);
                    }

                    // Record Vehicle replacement.
                    if (!Objects.equals(oldVehicleId, finalVehicleId)) {

                        saveEvent(
                                run.getServiceRunId(),
                                "VEHICLE_REPLACED",
                                "Vehicle changed from ID " + oldVehicleId
                                        + " to ID " + finalVehicleId);
                    }

                    String description =
                            override.getDescription() != null
                                    && !override.getDescription().isBlank()
                                            ? override.getDescription()
                                            : "Date-specific schedule override applied";

                    saveEvent(
                            run.getServiceRunId(),
                            "OTHER",
                            description);
                });
    }

    // Find an active route.
    private Route getActiveRoute(Long routeId) {

        return routeRepository.findByRouteIdAndIsActiveTrue(routeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Route does not exist or is inactive"));
    }

    // Find the active weekly schedule for a route and date.
    private Schedule getActiveSchedule(
            Long routeId,
            LocalDate serviceDate) {

        String weekday = serviceDate.getDayOfWeek().name();

        return scheduleRepository.findByRouteIdOrderByScheduleIdAsc(routeId)
                .stream()
                .filter(Schedule::isActive)
                .filter(schedule -> weekday.equals(schedule.getWeekday()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No active weekly schedule exists for this route on the selected date"));
    }

    // Validate a Driver and Vehicle when their IDs are provided.
    private void validateAssignments(Long driverId, Long vehicleId) {

        if (driverId != null) {

            Driver driver = driverRepository.findById(driverId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Driver not found"));

            if (!"ACTIVE".equalsIgnoreCase(driver.getEmploymentStatus())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Selected Driver is not active");
            }
        }

        if (vehicleId != null) {

            vehicleRepository.findByVehicleIdAndVehicleStatus(
                    vehicleId, "AVAILABLE")
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Selected Vehicle is not available"));
        }
    }

    // Validate the final effective assignment.
    private void validateEffectiveAssignments(
            Long driverId,
            Long vehicleId,
            boolean cancelled) {

        // Daily runs require both IDs, including cancelled runs.
        if (driverId == null || vehicleId == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A daily collection run must have both a Driver and a Vehicle assigned");
        }

        // A cancelled run retains its assignment but does not require
        // the Driver to be active or the Vehicle to be available.
        if (!cancelled) {
            validateAssignments(driverId, vehicleId);
        }
    }

    // Check whether the original route assignment can be restored.
    private boolean isOriginalAssignmentAvailable(Route route) {

        return route.getDriverId() != null
                && route.getVehicleId() != null
                && driverRepository.findByDriverIdAndEmploymentStatus(
                        route.getDriverId(), "ACTIVE").isPresent()
                && vehicleRepository.findByVehicleIdAndVehicleStatus(
                        route.getVehicleId(), "AVAILABLE").isPresent();
    }

    // Validate the request object.
    private void validateRequest(ScheduleOverrideRequest request) {

        if (request == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Override details are required");
        }
    }

    // Validate service date using India time.
    private void validateServiceDate(LocalDate serviceDate) {

        if (serviceDate == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Service date is required");
        }

        if (serviceDate.isBefore(LocalDate.now(APP_ZONE))) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Past service dates cannot be overridden");
        }
    }

    // Find the daily run ID, if one exists.
    private Long findServiceRunId(
            Long scheduleId,
            LocalDate serviceDate) {

        return serviceRunRepository
                .findByScheduleIdAndServiceDate(scheduleId, serviceDate)
                .map(ServiceRun::getServiceRunId)
                .orElse(null);
    }

    // Save a service-run event.
    private void saveEvent(
            Long serviceRunId,
            String eventType,
            String description) {

        ServiceRunEvent event = new ServiceRunEvent();

        event.setServiceRunId(serviceRunId);
        event.setEventType(eventType);

        String safeDescription = description != null
                ? description
                : "Service run updated";

        event.setDescription(
                safeDescription.length() > 500
                        ? safeDescription.substring(0, 500)
                        : safeDescription);

        event.setReportedAt(LocalDateTime.now(APP_ZONE));

        eventRepository.save(event);
    }

    // Send a notification to the account associated with a Driver.
    private void notifyDriver(
            Long driverId,
            String title,
            String message,
            String notificationType,
            Long serviceRunId) {

        if (driverId == null) {
            return;
        }

        Driver driver = driverRepository.findById(driverId).orElse(null);

        if (driver == null || driver.getUserId() == null) {
            return;
        }

        notificationService.createNotification(
                driver.getUserId(),
                title,
                message,
                notificationType,
                serviceRunId);
    }

    // Notify the previous and new Drivers after reassignment.
    private void notifyDriverReassignment(
            Long oldDriverId,
            Long newDriverId,
            LocalDate serviceDate,
            Long serviceRunId) {

        if (Objects.equals(oldDriverId, newDriverId)) {
            return;
        }

        String date = serviceDate.toString();

        notifyDriver(
                oldDriverId,
                "Collection assignment changed",
                "Your assignment for " + date
                        + " has been changed to another Driver.",
                "DRIVER_REASSIGNED",
                serviceRunId);

        notifyDriver(
                newDriverId,
                "New collection assignment",
                "You have been assigned a collection run for "
                        + date + ".",
                "NEW_ASSIGNMENT",
                serviceRunId);
    }
}
