
package com.wastewise.ward;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/wards")
public class WardController {

    private final WardService wardService;

    // Constructor injection
    public WardController(WardService wardService) {
        this.wardService = wardService;
    }

    // Get all wards
    @GetMapping
    public ResponseEntity<List<Ward>> getAllWards() {
        return ResponseEntity.ok(wardService.getAllWards());
    }

    // Get ward by ID
    @GetMapping("/{id}")
    public ResponseEntity<Ward> getWardById(@PathVariable Long id) {
        return wardService.getWardById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Add a new ward
    @PostMapping
    public ResponseEntity<Ward> addWard(@RequestBody Ward ward) {
        Ward savedWard = wardService.saveWard(ward);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedWard);
    }
    
 // Update an existing ward
    @PutMapping("/{id}")
    public ResponseEntity<Ward> updateWard(
            @PathVariable Long id,
            @RequestBody Ward ward) {

        return wardService.updateWard(id, ward)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
    
 // Activate or deactivate a ward
    @PatchMapping("/{id}/status")
    public ResponseEntity<Ward> updateWardStatus(
            @PathVariable Long id,
            @RequestParam Boolean isActive) {

        return wardService.updateWardStatus(id, isActive)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
    
}
