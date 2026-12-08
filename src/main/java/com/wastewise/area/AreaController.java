
package com.wastewise.area;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/areas")
public class AreaController {

    private final AreaService areaService;

    public AreaController(AreaService areaService) {
        this.areaService = areaService;
    }

    // Get all areas
    @GetMapping
    public ResponseEntity<List<Area>> getAllAreas() {
        return ResponseEntity.ok(areaService.getAllAreas());
    }

    // Get only active areas for public citizen registration
    @GetMapping("/active")
    public ResponseEntity<List<Area>> getActiveAreas() {
        return ResponseEntity.ok(areaService.getActiveAreas());
    }

    // Get area by ID
    @GetMapping("/{id}")
    public ResponseEntity<Area> getAreaById(@PathVariable Long id) {

        return areaService.getAreaById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Add a new area
    @PostMapping
    public ResponseEntity<Area> addArea(
            @RequestBody Area area,
            @RequestParam Long wardId) {

        Area savedArea = areaService.saveArea(area, wardId);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(savedArea);
    }

    // Update area details
    @PutMapping("/{id}")
    public ResponseEntity<Area> updateArea(
            @PathVariable Long id,
            @RequestBody Area area,
            @RequestParam Long wardId) {

        return areaService.updateArea(id, area, wardId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Activate or deactivate an area
    @PatchMapping("/{id}/status")
    public ResponseEntity<Area> updateAreaStatus(
            @PathVariable Long id,
            @RequestParam Boolean isActive) {

        return areaService.updateAreaStatus(id, isActive)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
