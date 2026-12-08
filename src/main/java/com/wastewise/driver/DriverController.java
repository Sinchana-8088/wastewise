
package com.wastewise.driver;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/drivers")
public class DriverController {

    private final DriverService driverService;

    public DriverController(DriverService driverService) {
        this.driverService = driverService;
    }

    // Logged-in driver's own profile
    @GetMapping("/me")
    public ResponseEntity<Driver> getMyProfile(
            Authentication authentication) {

        return driverService.getMyDriverProfile(authentication)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Admin: Get all drivers
    @GetMapping
    public ResponseEntity<List<Driver>> getAllDrivers() {
        return ResponseEntity.ok(driverService.getAllDrivers());
    }

    // Admin: Get driver by ID
    @GetMapping("/{id}")
    public ResponseEntity<Driver> getDriverById(
            @PathVariable Long id) {

        return driverService.getDriverById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Admin: Register a driver
    @PostMapping
    public ResponseEntity<Driver> addDriver(
            @RequestBody DriverRegistrationRequest request) {

        Driver savedDriver = driverService.registerDriver(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedDriver);
    }

    // Admin: Update driver and linked user credentials
    @PutMapping("/{id}")
    public ResponseEntity<Driver> updateDriver(
            @PathVariable Long id,
            @RequestBody DriverUpdateRequest request) {

        return driverService.updateDriver(id, request)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Admin: Reset driver's password
    @PatchMapping("/{id}/password")
    public ResponseEntity<Void> resetDriverPassword(
            @PathVariable Long id,
            @RequestBody DriverPasswordResetRequest request) {

        driverService.resetDriverPassword(id, request.getNewPassword());

        return ResponseEntity.noContent().build();
    }

    // Admin: Activate or deactivate a driver
    @PatchMapping("/{id}/status")
    public ResponseEntity<Driver> updateDriverStatus(
            @PathVariable Long id,
            @RequestParam String employmentStatus) {

        return driverService.updateDriverStatus(id, employmentStatus)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Admin: Permanently delete driver and linked user when safe
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDriver(
            @PathVariable Long id) {

        driverService.deleteDriver(id);
        return ResponseEntity.noContent().build();
    }
}
