
package com.wastewise.schedule;

import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.route.RouteRepository;

@Service
public class ScheduleService {

    private final ScheduleRepository scheduleRepository;
    private final RouteRepository routeRepository;

    private static final Set<String> VALID_WEEKDAYS = Set.of(
        "MONDAY",
        "TUESDAY",
        "WEDNESDAY",
        "THURSDAY",
        "FRIDAY",
        "SATURDAY",
        "SUNDAY"
    );

    public ScheduleService(
            ScheduleRepository scheduleRepository,
            RouteRepository routeRepository) {

        this.scheduleRepository = scheduleRepository;
        this.routeRepository = routeRepository;
    }

    // Get all schedules
    public List<Schedule> getAllSchedules() {
        return scheduleRepository.findAll();
    }

    // Get schedule by ID
    public Schedule getScheduleById(Long id) {

        return scheduleRepository.findById(id)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Schedule not found"
                )
            );
    }

    // Get schedules by route ID
    public List<Schedule> getSchedulesByRouteId(Long routeId) {

        if (!routeRepository.existsById(routeId)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Route not found"
            );
        }

        return scheduleRepository
            .findByRouteIdOrderByScheduleIdAsc(routeId);
    }

    // Create schedule
    public Schedule createSchedule(ScheduleRequest request) {

        validateRequest(request);

        if (!routeRepository.existsById(request.routeId())) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Route not found"
            );
        }

        String weekday = request.weekday().trim().toUpperCase();

        if (scheduleRepository.existsByRouteIdAndWeekday(
                request.routeId(), weekday)) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Schedule already exists for this route and weekday"
            );
        }

        Schedule schedule = new Schedule();

        schedule.setRouteId(request.routeId());
        schedule.setWeekday(weekday);
        schedule.setStartTime(request.startTime());
        schedule.setActive(true);

        return scheduleRepository.save(schedule);
    }

    // Update schedule
    public Schedule updateSchedule(
            Long id,
            ScheduleRequest request) {

        validateRequest(request);

        Schedule schedule = getScheduleById(id);

        if (!routeRepository.existsById(request.routeId())) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Route not found"
            );
        }

        String weekday = request.weekday().trim().toUpperCase();

        if (scheduleRepository
                .existsByRouteIdAndWeekdayAndScheduleIdNot(
                    request.routeId(),
                    weekday,
                    id
                )) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Schedule already exists for this route and weekday"
            );
        }

        schedule.setRouteId(request.routeId());
        schedule.setWeekday(weekday);
        schedule.setStartTime(request.startTime());

        return scheduleRepository.save(schedule);
    }

    // Activate or deactivate schedule
    public Schedule updateScheduleStatus(
            Long id,
            boolean isActive) {

        Schedule schedule = getScheduleById(id);

        schedule.setActive(isActive);

        return scheduleRepository.save(schedule);
    }

    // Validate request
    private void validateRequest(ScheduleRequest request) {

        if (request == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Schedule request cannot be empty"
            );
        }

        if (request.routeId() == null || request.routeId() <= 0) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Valid route ID is required"
            );
        }

        if (request.weekday() == null ||
                !VALID_WEEKDAYS.contains(
                    request.weekday().trim().toUpperCase()
                )) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid weekday"
            );
        }

        if (request.startTime() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Start time is required"
            );
        }
    }
}
