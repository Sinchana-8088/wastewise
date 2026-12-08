
package com.wastewise.scheduleoverride;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/schedule-overrides")
public class ScheduleOverrideController {

    private final ScheduleOverrideService overrideService;

    public ScheduleOverrideController(
            ScheduleOverrideService overrideService) {
        this.overrideService = overrideService;
    }

    // Create an override
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ScheduleOverride createOverride(
            @RequestBody ScheduleOverrideRequest request) {

        return overrideService.createOverride(request);
    }

    // Get an override by ID
    @GetMapping("/{overrideId}")
    public ScheduleOverride getOverride(
            @PathVariable Long overrideId) {

        return overrideService.getOverrideById(overrideId);
    }

    // Get overrides for a particular date
    @GetMapping("/date/{serviceDate}")
    public List<ScheduleOverride> getOverridesByDate(
            @PathVariable LocalDate serviceDate) {

        return overrideService.getOverridesByDate(serviceDate);
    }

    // Get overrides for a particular route
    @GetMapping("/route/{routeId}")
    public List<ScheduleOverride> getOverridesByRoute(
            @PathVariable Long routeId) {

        return overrideService.getOverridesByRoute(routeId);
    }

    // Update an existing override
    @PutMapping("/{overrideId}")
    public ScheduleOverride updateOverride(
            @PathVariable Long overrideId,
            @RequestBody ScheduleOverrideRequest request) {

        return overrideService.updateOverride(overrideId, request);
    }

    // Delete an override
    @DeleteMapping("/{overrideId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteOverride(
            @PathVariable Long overrideId) {

        overrideService.deleteOverride(overrideId);
    }
}
