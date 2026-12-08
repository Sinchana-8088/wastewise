package com.wastewise.schedule;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/schedules")
public class ScheduleController {

    private final ScheduleService scheduleService;

    public ScheduleController(ScheduleService scheduleService) {
        this.scheduleService = scheduleService;
    }

    // GET WEEKLY SCHEDULES FOR LOGGED-IN CITIZEN
    @GetMapping("/me")
    public List<CitizenScheduleResponse> getMySchedules(
            Authentication authentication) {

        return scheduleService.getMySchedules(authentication);
    }

    // GET ALL SCHEDULES - ADMIN
    @GetMapping
    public List<Schedule> getAllSchedules() {
        return scheduleService.getAllSchedules();
    }

    // GET SCHEDULE BY ID - ADMIN
    @GetMapping("/{id}")
    public Schedule getScheduleById(@PathVariable Long id) {
        return scheduleService.getScheduleById(id);
    }

    // GET SCHEDULES BY ROUTE ID - ADMIN
    @GetMapping("/route/{routeId}")
    public List<Schedule> getSchedulesByRouteId(
            @PathVariable Long routeId) {

        return scheduleService.getSchedulesByRouteId(routeId);
    }

    // CREATE SCHEDULE - ADMIN
    @PostMapping
    public Schedule createSchedule(
            @RequestBody ScheduleRequest request) {

        return scheduleService.createSchedule(request);
    }

    // UPDATE SCHEDULE - ADMIN
    @PutMapping("/{id}")
    public Schedule updateSchedule(
            @PathVariable Long id,
            @RequestBody ScheduleRequest request) {

        return scheduleService.updateSchedule(id, request);
    }

    // ACTIVATE OR DEACTIVATE SCHEDULE - ADMIN
    @PatchMapping("/{id}/status")
    public Schedule updateScheduleStatus(
            @PathVariable Long id,
            @RequestParam boolean isActive) {

        return scheduleService.updateScheduleStatus(id, isActive);
    }
}