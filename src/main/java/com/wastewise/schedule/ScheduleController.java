
package com.wastewise.schedule;

import java.util.List;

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

    // Get all schedules
    @GetMapping
    public List<Schedule> getAllSchedules() {
        return scheduleService.getAllSchedules();
    }

    // Get schedule by ID
    @GetMapping("/{id}")
    public Schedule getScheduleById(@PathVariable Long id) {
        return scheduleService.getScheduleById(id);
    }

    // Get schedules by route ID
    @GetMapping("/route/{routeId}")
    public List<Schedule> getSchedulesByRouteId(
            @PathVariable Long routeId) {

        return scheduleService.getSchedulesByRouteId(routeId);
    }

    // Create schedule
    @PostMapping
    public Schedule createSchedule(
            @RequestBody ScheduleRequest request) {

        return scheduleService.createSchedule(request);
    }

    // Update schedule
    @PutMapping("/{id}")
    public Schedule updateSchedule(
            @PathVariable Long id,
            @RequestBody ScheduleRequest request) {

        return scheduleService.updateSchedule(id, request);
    }

    // Activate or deactivate schedule
    @PatchMapping("/{id}/status")
    public Schedule updateScheduleStatus(
            @PathVariable Long id,
            @RequestParam boolean isActive) {

        return scheduleService.updateScheduleStatus(
            id, isActive
        );
    }
}
