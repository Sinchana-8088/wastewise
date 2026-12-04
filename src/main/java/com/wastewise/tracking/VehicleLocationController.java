
package com.wastewise.tracking;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/tracking")
public class VehicleLocationController {

    private final VehicleLocationService locationService;

    public VehicleLocationController(
            VehicleLocationService locationService) {
        this.locationService = locationService;
    }

    // Driver sends GPS location during an active collection run.
    @PostMapping("/location")
    public ResponseEntity<VehicleLocationResponse> updateLocation(
            @Valid @RequestBody VehicleLocationRequest request) {

        VehicleLocationResponse response =
                locationService.updateLocation(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Citizen views the live collection vehicle in their area.
    @GetMapping("/live")
    public ResponseEntity<CitizenLiveLocationResponse> getCitizenLiveLocation() {

        CitizenLiveLocationResponse response =
                locationService.getCitizenLiveLocation();

        return ResponseEntity.ok(response);
    }
}
