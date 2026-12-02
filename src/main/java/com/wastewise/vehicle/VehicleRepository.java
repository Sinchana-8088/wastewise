
package com.wastewise.vehicle;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface VehicleRepository
        extends JpaRepository<Vehicle, Long> {

    boolean existsByRegistrationNumber(String registrationNumber);

    boolean existsByRegistrationNumberAndVehicleIdNot(
            String registrationNumber, Long vehicleId);

    boolean existsByAssignedDriverId(Long assignedDriverId);

    boolean existsByAssignedDriverIdAndVehicleIdNot(
            Long assignedDriverId, Long vehicleId);
}
