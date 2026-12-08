
package com.wastewise.schedule;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.area.Area;
import com.wastewise.area.AreaRepository;
import com.wastewise.route.Route;
import com.wastewise.route.RouteArea;
import com.wastewise.route.RouteAreaRepository;
import com.wastewise.route.RouteRepository;
import com.wastewise.servicerun.ServiceRun;
import com.wastewise.servicerun.ServiceRunRepository;
import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@Service
public class ScheduleService {

    private final ScheduleRepository scheduleRepository;
    private final RouteRepository routeRepository;
    private final RouteAreaRepository routeAreaRepository;
    private final AreaRepository areaRepository;
    private final UserRepository userRepository;
    private final ServiceRunRepository serviceRunRepository;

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
            RouteRepository routeRepository,
            RouteAreaRepository routeAreaRepository,
            AreaRepository areaRepository,
            UserRepository userRepository,
            ServiceRunRepository serviceRunRepository) {

        this.scheduleRepository = scheduleRepository;
        this.routeRepository = routeRepository;
        this.routeAreaRepository = routeAreaRepository;
        this.areaRepository = areaRepository;
        this.userRepository = userRepository;
        this.serviceRunRepository = serviceRunRepository;
    }

    // GET ALL SCHEDULES - ADMIN
    public List<Schedule> getAllSchedules() {
        return scheduleRepository.findAll();
    }

    // GET SCHEDULE BY ID - ADMIN
    public Schedule getScheduleById(Long id) {
        return scheduleRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Schedule not found"
                        )
                );
    }

    // GET SCHEDULES BY ROUTE ID - ADMIN
    public List<Schedule> getSchedulesByRouteId(Long routeId) {

        if (!routeRepository.existsById(routeId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Route not found"
            );
        }

        return scheduleRepository.findByRouteIdOrderByScheduleIdAsc(routeId);
    }

    // GET CURRENTLY EFFECTIVE WEEKLY SCHEDULES FOR A CITIZEN
    @Transactional(readOnly = true)
    public List<CitizenScheduleResponse> getMySchedules(
            Authentication authentication) {

        User citizen = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Citizen account not found"
                        )
                );

        if (!"CITIZEN".equals(citizen.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only citizens can view their collection schedule"
            );
        }

        if (!Boolean.TRUE.equals(citizen.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account is inactive"
            );
        }

        Long areaId = citizen.getAreaId();

        if (areaId == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No collection area is registered for your account"
            );
        }

        Area area = areaRepository.findById(areaId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Your registered area was not found"
                        )
                );

        List<RouteArea> routeAreas = routeAreaRepository.findByAreaId(areaId);

        List<CitizenScheduleResponse> responses = new ArrayList<>();
        Set<Long> processedRouteIds = new HashSet<>();

        LocalDate today = LocalDate.now();

        for (RouteArea routeArea : routeAreas) {

            Long routeId = routeArea.getRouteId();

            if (!processedRouteIds.add(routeId)) {
                continue;
            }

            Route route = routeRepository
                    .findByRouteIdAndIsActiveTrue(routeId)
                    .orElse(null);

            if (route == null) {
                continue;
            }

            List<Schedule> schedules =
                    scheduleRepository
                            .findByRouteIdAndIsActiveTrueOrderByScheduleIdAsc(routeId);

            for (Schedule schedule : schedules) {

                boolean effectiveToday =
                        !schedule.getEffectiveFrom().isAfter(today)
                        && (schedule.getEffectiveTo() == null
                            || !schedule.getEffectiveTo().isBefore(today));

                if (!effectiveToday) {
                    continue;
                }

                responses.add(
                        new CitizenScheduleResponse(
                                schedule.getScheduleId(),
                                route.getRouteId(),
                                route.getRouteName(),
                                area.getAreaId(),
                                area.getAreaName(),
                                schedule.getWeekday(),
                                schedule.getStartTime()
                        )
                );
            }
        }

        return responses;
    }

    // CREATE SCHEDULE - ADMIN
    @Transactional
    public Schedule createSchedule(ScheduleRequest request) {

        validateRequest(request);

        if (!routeRepository.existsById(request.routeId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Route not found"
            );
        }

        String weekday = request.weekday().trim().toUpperCase();

        LocalDate effectiveFrom = request.effectiveFrom() != null
                ? request.effectiveFrom()
                : LocalDate.now();

        validateEffectiveFrom(effectiveFrom, false);

        boolean conflict = scheduleRepository.existsOverlappingSchedule(
                request.routeId(),
                weekday,
                effectiveFrom,
                null
        );

        if (conflict) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "An active schedule already exists for this route and weekday during the requested period"
            );
        }

        Schedule schedule = new Schedule();

        schedule.setRouteId(request.routeId());
        schedule.setWeekday(weekday);
        schedule.setStartTime(request.startTime());
        schedule.setEffectiveFrom(effectiveFrom);
        schedule.setEffectiveTo(null);
        schedule.setActive(true);

        return scheduleRepository.save(schedule);
    }

    // RESCHEDULE - CREATE A NEW SCHEDULE VERSION
    @Transactional
    public Schedule updateSchedule(Long id, ScheduleRequest request) {

        validateRequest(request);

        Schedule oldSchedule = getScheduleById(id);

        if (!oldSchedule.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "An inactive schedule cannot be rescheduled. Activate it first."
            );
        }

        if (oldSchedule.getEffectiveTo() != null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This schedule version has already ended and cannot be rescheduled"
            );
        }

        if (!routeRepository.existsById(request.routeId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Route not found"
            );
        }

        if (request.effectiveFrom() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "An effective date is required when rescheduling"
            );
        }

        LocalDate effectiveFrom = request.effectiveFrom();

        validateEffectiveFrom(effectiveFrom, true);

        if (!effectiveFrom.isAfter(oldSchedule.getEffectiveFrom())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The new effective date must be after the original schedule start date"
            );
        }

        String weekday = request.weekday().trim().toUpperCase();

        boolean conflict = scheduleRepository.existsOverlappingSchedule(
                request.routeId(),
                weekday,
                effectiveFrom,
                id
        );

        if (conflict) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Another active schedule already exists for this route and weekday during the requested period"
            );
        }

        // Cancel only future runs that have not started.
        // Completed, delayed, disrupted and in-progress runs remain untouched.
        List<ServiceRun> futureUnstartedRuns =
                serviceRunRepository.findUnstartedFutureRunsForSchedule(
                        oldSchedule.getScheduleId(),
                        effectiveFrom,
                        List.of("PLANNED", "READY")
                );

        for (ServiceRun run : futureUnstartedRuns) {
            run.setRunStatus("CANCELLED");
        }

        if (!futureUnstartedRuns.isEmpty()) {
            serviceRunRepository.saveAll(futureUnstartedRuns);
        }

        // Close the existing schedule version.
        oldSchedule.setEffectiveTo(effectiveFrom.minusDays(1));
        scheduleRepository.save(oldSchedule);

        // Create a new schedule version.
        Schedule newSchedule = new Schedule();

        newSchedule.setRouteId(request.routeId());
        newSchedule.setWeekday(weekday);
        newSchedule.setStartTime(request.startTime());
        newSchedule.setEffectiveFrom(effectiveFrom);
        newSchedule.setEffectiveTo(null);
        newSchedule.setActive(true);

        return scheduleRepository.save(newSchedule);
    }

    // ACTIVATE OR DEACTIVATE SCHEDULE - ADMIN
    @Transactional
    public Schedule updateScheduleStatus(Long id, boolean isActive) {

        Schedule schedule = getScheduleById(id);

        schedule.setActive(isActive);

        return scheduleRepository.save(schedule);
    }

    // VALIDATE EFFECTIVE DATE
    private void validateEffectiveFrom(
            LocalDate effectiveFrom,
            boolean isRescheduling) {

        if (effectiveFrom == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Effective date is required"
            );
        }

        LocalDate today = LocalDate.now();

        if (isRescheduling && !effectiveFrom.isAfter(today)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Rescheduling must start from a future date so today's collections remain unchanged"
            );
        }

        if (!isRescheduling && effectiveFrom.isBefore(today)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A new schedule cannot start in the past"
            );
        }
    }

    // VALIDATE SCHEDULE REQUEST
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
                        request.weekday().trim().toUpperCase())) {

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
