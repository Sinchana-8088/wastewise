
package com.wastewise.tracking;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface VehicleLocationRepository
        extends JpaRepository<VehicleLocation, Long> {

    Optional<VehicleLocation> findFirstByVehicleIdOrderByRecordedAtDesc(
            Long vehicleId);
}
