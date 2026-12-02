
package com.wastewise.ward;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
public class WardService {

    private final WardRepository wardRepository;

    // Constructor injection
    public WardService(WardRepository wardRepository) {
        this.wardRepository = wardRepository;
    }
    
 // Get all wards
    public List<Ward> getAllWards() {
        return wardRepository.findAll();
    }
    
    // update ward
    public Optional<Ward> updateWard(Long wardId, Ward updatedWard) {

        return wardRepository.findById(wardId)
                .map(existingWard -> {

                    existingWard.setWardNumber(updatedWard.getWardNumber());
                    existingWard.setWardName(updatedWard.getWardName());
                    existingWard.setDescription(updatedWard.getDescription());
                    existingWard.setIsActive(updatedWard.getIsActive());

                    return wardRepository.save(existingWard);
                });
    }

    // Get a ward by ID
    public Optional<Ward> getWardById(Long wardId) {
        return wardRepository.findById(wardId);
    }

    // Save a new ward
    public Ward saveWard(Ward ward) {
        return wardRepository.save(ward);
    }
    
 // Activate or deactivate a ward
    public Optional<Ward> updateWardStatus(Long wardId, Boolean isActive) {

        return wardRepository.findById(wardId)
                .map(existingWard -> {

                    existingWard.setIsActive(isActive);

                    return wardRepository.save(existingWard);
                });
    }
    
}
