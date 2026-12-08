
package com.wastewise.area;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.wastewise.ward.Ward;
import com.wastewise.ward.WardRepository;

@Service
public class AreaService {

    private final AreaRepository areaRepository;
    private final WardRepository wardRepository;

    public AreaService(
            AreaRepository areaRepository,
            WardRepository wardRepository) {

        this.areaRepository = areaRepository;
        this.wardRepository = wardRepository;
    }

    // Get all areas
    public List<Area> getAllAreas() {
        return areaRepository.findAll();
    }

    // Get only active areas for citizen registration
    public List<Area> getActiveAreas() {
        return areaRepository.findByIsActiveTrue();
    }

    // Get area by ID
    public Optional<Area> getAreaById(Long areaId) {
        return areaRepository.findById(areaId);
    }

    // Add a new area to an existing ward
    public Area saveArea(Area area, Long wardId) {

        Ward ward = wardRepository.findById(wardId)
                .orElseThrow(() ->
                    new RuntimeException("Ward not found"));

        area.setWard(ward);

        return areaRepository.save(area);
    }

    // Update existing area
    public Optional<Area> updateArea(
            Long areaId, Area updatedArea, Long wardId) {

        return areaRepository.findById(areaId)
                .map(existingArea -> {

                    Ward ward = wardRepository.findById(wardId)
                            .orElseThrow(() ->
                                new RuntimeException("Ward not found"));

                    existingArea.setAreaName(updatedArea.getAreaName());
                    existingArea.setPincode(updatedArea.getPincode());
                    existingArea.setIsActive(updatedArea.getIsActive());
                    existingArea.setWard(ward);

                    return areaRepository.save(existingArea);
                });
    }

    // Activate or deactivate an area
    public Optional<Area> updateAreaStatus(
            Long areaId, Boolean isActive) {

        return areaRepository.findById(areaId)
                .map(existingArea -> {

                    existingArea.setIsActive(isActive);

                    return areaRepository.save(existingArea);
                });
    }
}
