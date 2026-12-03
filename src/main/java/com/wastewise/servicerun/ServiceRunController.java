package com.wastewise.servicerun;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/service-runs")
public class ServiceRunController {

    private final ServiceRunService serviceRunService;

    public ServiceRunController(ServiceRunService serviceRunService) {
        this.serviceRunService = serviceRunService;
    }

    // Get all service runs
    @GetMapping
    public List<ServiceRun> getAllServiceRuns() {
        return serviceRunService.getAllServiceRuns();
    }
 // Get service runs assigned to a particular driver
    @GetMapping("/driver/{driverId}")
    public List<ServiceRun> getDriverServiceRuns(
            @PathVariable Long driverId) {

        return serviceRunService.getDriverServiceRuns(driverId);
    }
 // Get one service run assigned to a particular driver
    @GetMapping("/driver/{driverId}/runs/{serviceRunId}")
    public ServiceRun getDriverServiceRunById(
            @PathVariable Long driverId,
            @PathVariable Long serviceRunId) {

        return serviceRunService.getDriverServiceRunById(
                driverId, serviceRunId);
    }
 // Allow a driver to update timings for their assigned service run
    @PatchMapping("/driver/{driverId}/runs/{serviceRunId}/times")
    public ServiceRun updateDriverRunTimes(
            @PathVariable Long driverId,
            @PathVariable Long serviceRunId,
            @RequestBody ServiceRunTimesRequest request) {

        return serviceRunService.updateDriverRunTimes(
                driverId, serviceRunId, request);
    }
 // Allow a driver to update the status of their assigned service run
    @PatchMapping("/driver/{driverId}/runs/{serviceRunId}/status")
    public ServiceRun updateDriverRunStatus(
            @PathVariable Long driverId,
            @PathVariable Long serviceRunId,
            @RequestParam String runStatus) {

        return serviceRunService.updateDriverRunStatus(
                driverId, serviceRunId, runStatus);
    }
    
    // Get service run by ID
    @GetMapping("/{id}")
    public ServiceRun getServiceRunById(@PathVariable Long id) {
        return serviceRunService.getServiceRunById(id);
    }

    // Get service runs by date
    @GetMapping("/date/{serviceDate}")
    public List<ServiceRun> getServiceRunsByDate(
            @PathVariable
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate serviceDate) {

        return serviceRunService.getServiceRunsByDate(serviceDate);
    }

    // Generate daily runs for all matching active schedules
    @PostMapping("/generate")
    public List<ServiceRun> generateDailyRuns(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate serviceDate) {

        return serviceRunService.generateDailyRuns(serviceDate);
    }

    // Update service run status
    @PatchMapping("/{id}/status")
    public ServiceRun updateRunStatus(
            @PathVariable Long id,
            @RequestParam String runStatus) {

        return serviceRunService.updateRunStatus(id, runStatus);
    }

    // Update actual timings
    @PatchMapping("/{id}/times")
    public ServiceRun updateRunTimes(
            @PathVariable Long id,
            @RequestBody ServiceRunTimesRequest request) {

        return serviceRunService.updateRunTimes(id, request);
    }

    // Replace driver or vehicle
    @PatchMapping("/{id}/assignment")
    public ServiceRun updateAssignment(
            @PathVariable Long id,
            @RequestBody ServiceRunAssignmentRequest request) {

        return serviceRunService.updateAssignment(id, request);
    }
}