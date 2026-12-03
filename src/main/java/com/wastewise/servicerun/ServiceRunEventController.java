package com.wastewise.servicerun;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/service-runs/{serviceRunId}/events")
public class ServiceRunEventController {

    private final ServiceRunEventService eventService;

    public ServiceRunEventController(
            ServiceRunEventService eventService) {

        this.eventService = eventService;
    }

    // Get all events belonging to a service run
    @GetMapping
    public List<ServiceRunEvent> getEvents(
            @PathVariable Long serviceRunId) {

        return eventService.getEventsByServiceRunId(serviceRunId);
    }

    // Record a new operational event
    @PostMapping
    public ServiceRunEvent createEvent(
            @PathVariable Long serviceRunId,
            @RequestBody ServiceRunEventRequest request) {

        return eventService.createEvent(serviceRunId, request);
    }
}