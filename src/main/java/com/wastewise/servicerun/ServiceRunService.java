package com.wastewise.servicerun;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.driver.DriverRepository;
import com.wastewise.route.Route;
import com.wastewise.route.RouteRepository;
import com.wastewise.schedule.Schedule;
import com.wastewise.schedule.ScheduleRepository;
import com.wastewise.vehicle.VehicleRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@Service
public class ServiceRunService {

    private final ServiceRunRepository serviceRunRepository;
    private final ScheduleRepository scheduleRepository;
    private final RouteRepository routeRepository;
    private final DriverRepository driverRepository;
    private final VehicleRepository vehicleRepository;
    private final ServiceRunEventRepository eventRepository;
    private final UserRepository userRepository;

    private static final Set<String> VALID_STATUSES = Set.of(
        "PLANNED",
        "READY",
        "DELAYED",
        "IN_PROGRESS",
        "COMPLETED",
        "DISRUPTED",
        "CANCELLED"
    );

    public ServiceRunService(
            ServiceRunRepository serviceRunRepository,
            ScheduleRepository scheduleRepository,
            RouteRepository routeRepository,
            DriverRepository driverRepository,
            VehicleRepository vehicleRepository,
            ServiceRunEventRepository eventRepository,
            UserRepository userRepository) {

        this.serviceRunRepository = serviceRunRepository;
        this.scheduleRepository = scheduleRepository;
        this.routeRepository = routeRepository;
        this.driverRepository = driverRepository;
        this.vehicleRepository = vehicleRepository;
        this.eventRepository = eventRepository;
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
                    "You cannot access another driver's service runs"
            );
        }
    }

    // Get all service runs
    public List<ServiceRun> getAllServiceRuns() {
        return serviceRunRepository.findAll();
    }
    public List<ServiceRun> getDriverServiceRuns(Long driverId) {
    validateDriverOwnership(driverId);

        // Check whether the driver exists
        driverRepository.findById(driverId)
                .orElseThrow(() -> new RuntimeException("Driver not found"));

        // Get service runs assigned to this driver
        return serviceRunRepository
                .findByDriverIdOrderByServiceDateDescPlannedStartTimeAsc(driverId);
    }
 // Get one service run assigned to a particular driver
    public ServiceRun getDriverServiceRunById(Long driverId, Long serviceRunId) {
    validateDriverOwnership(driverId);
        // Check whether the driver exists
        if (!driverRepository.existsById(driverId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Driver not found"
            );
        }

        // Find the service run only if it belongs to this driver
        return serviceRunRepository
                .findByServiceRunIdAndDriverId(serviceRunId, driverId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Service run not found for this driver"
                ));
    }
 // Allow a driver to update timings only for their assigned service run
    public ServiceRun updateDriverRunTimes(
            Long driverId,
            Long serviceRunId,
            ServiceRunTimesRequest request) {

        // Verify that this service run belongs to the driver
        getDriverServiceRunById(driverId, serviceRunId);

        // Reuse the existing timing validation and update logic
        return updateRunTimes(serviceRunId, request);
    }

    // Get one service run
    public ServiceRun getServiceRunById(Long id) {
        return serviceRunRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Service run not found"
            ));
    }

    // Get all runs for a particular date
    public List<ServiceRun> getServiceRunsByDate(LocalDate date) {

        if (date == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Service date is required"
            );
        }

        return serviceRunRepository
            .findByServiceDateOrderByServiceRunIdAsc(date);
    }

    // Generate daily runs from active weekly schedules
    @Transactional
    public List<ServiceRun> generateDailyRuns(LocalDate serviceDate) {

        if (serviceDate == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Service date is required"
            );
        }

        String weekday = serviceDate.getDayOfWeek().name();

        List<Schedule> schedules =
            scheduleRepository.findByWeekdayAndIsActiveTrue(weekday);

        List<ServiceRun> createdRuns = new ArrayList<>();

        for (Schedule schedule : schedules) {

            // Skip if a run already exists for this schedule and date
            if (serviceRunRepository.existsByScheduleIdAndServiceDate(
                    schedule.getScheduleId(), serviceDate)) {
                continue;
            }

            // Find the route belonging to this schedule
            Route route = routeRepository.findById(schedule.getRouteId())
                .orElse(null);

            // Ignore missing or inactive routes
            if (route == null || !Boolean.TRUE.equals(route.getIsActive())) {
                continue;
            }

         // Check that an active driver and an existing vehicle are assigned
            if (route.getDriverId() == null
                    || route.getVehicleId() == null
                    || driverRepository.findByDriverIdAndEmploymentStatus(
                            route.getDriverId(), "ACTIVE").isEmpty()
                    || vehicleRepository.findByVehicleIdAndVehicleStatus(
                            route.getVehicleId(), "AVAILABLE").isEmpty()) {
                continue;
            }

            ServiceRun run = new ServiceRun();

            run.setScheduleId(schedule.getScheduleId());
            run.setServiceDate(serviceDate);
            run.setDriverId(route.getDriverId());
            run.setVehicleId(route.getVehicleId());
            run.setPlannedStartTime(schedule.getStartTime());
            run.setRunStatus("PLANNED");

            createdRuns.add(serviceRunRepository.save(run));
        }

        return createdRuns;
    }

    // Update daily run status

public ServiceRun updateRunStatus(Long id, String runStatus) {

    if (runStatus == null || runStatus.isBlank()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Service run status is required"
        );
    }

    String newStatus = runStatus.trim().toUpperCase();

    if (!VALID_STATUSES.contains(newStatus)) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid service run status"
        );
    }

    ServiceRun run = getServiceRunById(id);

    String currentStatus = run.getRunStatus();

    boolean allowed = switch (currentStatus) {
        case "PLANNED" -> Set.of(
                "READY", "DELAYED", "DISRUPTED", "CANCELLED"
        ).contains(newStatus);

        case "READY" -> Set.of(
                "IN_PROGRESS", "DELAYED", "DISRUPTED", "CANCELLED"
        ).contains(newStatus);

        case "DELAYED" -> Set.of(
                "READY", "DISRUPTED", "CANCELLED"
        ).contains(newStatus);

        case "DISRUPTED" -> Set.of(
                "READY", "CANCELLED"
        ).contains(newStatus);

        case "IN_PROGRESS" -> Set.of(
                "COMPLETED", "DELAYED", "DISRUPTED"
        ).contains(newStatus);

        case "COMPLETED", "CANCELLED" -> false;

        default -> false;
    };

    if (!allowed) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cannot change service run status from "
                        + currentStatus + " to " + newStatus
        );
    }

    run.setRunStatus(newStatus);

    return serviceRunRepository.save(run);
}

public ServiceRun updateDriverRunStatus(
        Long driverId,
        Long serviceRunId,
        String runStatus) {

    // Check whether this service run belongs to the driver
    ServiceRun run = getDriverServiceRunById(driverId, serviceRunId);

    if (runStatus == null || runStatus.isBlank()) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Service run status is required"
        );
    }

    String newStatus = runStatus.trim().toUpperCase();

    String currentStatus = run.getRunStatus();

    boolean allowed = switch (currentStatus) {
        case "READY" -> "IN_PROGRESS".equals(newStatus);
        case "IN_PROGRESS" -> "COMPLETED".equals(newStatus);
        default -> false;
    };

    if (!allowed) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Driver cannot change service run status from "
                        + currentStatus + " to " + newStatus
        );
    }

    run.setRunStatus(newStatus);

    return serviceRunRepository.save(run);
}

    // Update actual departure and collection times

public ServiceRun updateRunTimes(
        Long id,
        ServiceRunTimesRequest request) {

    if (request == null) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Time details are required"
        );
    }

    ServiceRun run = getServiceRunById(id);

    // Use existing values when a time is not included in the request.
    var departureTime = request.actualDepartureTime() != null
            ? request.actualDepartureTime()
            : run.getActualDepartureTime();

    var startTime = request.actualStartTime() != null
            ? request.actualStartTime()
            : run.getActualStartTime();

    var endTime = request.actualEndTime() != null
            ? request.actualEndTime()
            : run.getActualEndTime();

    // Validate the order of recorded times.
    if (departureTime != null && startTime != null
            && startTime.isBefore(departureTime)) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Collection start time cannot be before departure time"
        );
    }

    if (startTime != null && endTime != null
            && endTime.isBefore(startTime)) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Collection end time cannot be before start time"
        );
    }

    if (departureTime != null && endTime != null
            && endTime.isBefore(departureTime)) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Collection end time cannot be before departure time"
        );
    }

    run.setActualDepartureTime(departureTime);
    run.setActualStartTime(startTime);
    run.setActualEndTime(endTime);

    return serviceRunRepository.save(run);
}


    // Assign a replacement driver or vehicle
    @Transactional
    public ServiceRun updateAssignment(
            Long id,
            ServiceRunAssignmentRequest request) {

        if (request == null
                || request.driverId() == null
                || request.vehicleId() == null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Driver ID and vehicle ID are required"
            );
        }

        ServiceRun run = getServiceRunById(id);

        if (!driverRepository.existsById(request.driverId())) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Driver not found"
            );
        }

        if (driverRepository.findByDriverIdAndEmploymentStatus(
                request.driverId(), "ACTIVE").isEmpty()) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Driver is not active and cannot be assigned"
            );
        }

        if (!vehicleRepository.existsById(request.vehicleId())) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Vehicle not found"
            );
        }
        if (vehicleRepository.findByVehicleIdAndVehicleStatus(
                request.vehicleId(), "AVAILABLE").isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vehicle is not available for assignment"
            );
        }

        boolean driverChanged =
            !run.getDriverId().equals(request.driverId());

        boolean vehicleChanged =
            !run.getVehicleId().equals(request.vehicleId());

        if (!driverChanged && !vehicleChanged) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "No assignment changes were provided"
            );
        }

        String description = request.description();

        if (description == null || description.isBlank()) {
            description = "Daily service run assignment updated";
        }

        if (driverChanged) {

            ServiceRunEvent event = new ServiceRunEvent();

            event.setServiceRunId(id);
            event.setEventType("DRIVER_REPLACED");
            event.setDescription(description);
            event.setReportedAt(LocalDateTime.now());

            eventRepository.save(event);
        }

        if (vehicleChanged) {

            ServiceRunEvent event = new ServiceRunEvent();

            event.setServiceRunId(id);
            event.setEventType("VEHICLE_REPLACED");
            event.setDescription(description);
            event.setReportedAt(LocalDateTime.now());

            eventRepository.save(event);
        }

        run.setDriverId(request.driverId());
        run.setVehicleId(request.vehicleId());

        // The administrator can mark the run READY after reassignment.
        if (run.getRunStatus().equals("DISRUPTED")
                || run.getRunStatus().equals("DELAYED")) {
            run.setRunStatus("READY");
        }

        return serviceRunRepository.save(run);
    }
}