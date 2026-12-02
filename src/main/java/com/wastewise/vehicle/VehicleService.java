
package com.wastewise.vehicle;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.wastewise.driver.Driver;
import com.wastewise.driver.DriverRepository;

@Service
public class VehicleService {

    private final VehicleRepository vehicleRepository;
    private final DriverRepository driverRepository;

    public VehicleService(
            VehicleRepository vehicleRepository,
            DriverRepository driverRepository) {

        this.vehicleRepository = vehicleRepository;
        this.driverRepository = driverRepository;
    }

    // Validate vehicle status
    private void validateStatus(String status) {

        if (status == null ||
                !(status.equals("AVAILABLE") ||
                  status.equals("IN_USE") ||
                  status.equals("MAINTENANCE"))) {

            throw new IllegalArgumentException(
                    "Invalid status. Use AVAILABLE, IN_USE or MAINTENANCE");
        }
    }

    // Validate vehicle details
    private void validateVehicle(Vehicle vehicle) {

        if (vehicle.getRegistrationNumber() == null ||
                vehicle.getRegistrationNumber().isBlank()) {

            throw new IllegalArgumentException(
                    "Registration number is required");
        }

        if (vehicle.getVehicleType() == null ||
                vehicle.getVehicleType().isBlank()) {

            throw new IllegalArgumentException(
                    "Vehicle type is required");
        }

        if (vehicle.getCapacity() != null &&
                vehicle.getCapacity().signum() <= 0) {

            throw new IllegalArgumentException(
                    "Vehicle capacity must be greater than zero");
        }
    }

    // Validate assigned driver
    private void validateDriver(Long driverId) {

        if (driverId == null) {
            return;
        }

        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Driver not found"));

        if (!"ACTIVE".equals(driver.getEmploymentStatus())) {

            throw new IllegalArgumentException(
                    "Only active drivers can be assigned");
        }
    }

    // Get all vehicles
    public List<Vehicle> getAllVehicles() {

        return vehicleRepository.findAll();
    }

    // Get vehicle by ID
    public Optional<Vehicle> getVehicleById(Long vehicleId) {

        return vehicleRepository.findById(vehicleId);
    }

    // Register a new vehicle
    public Vehicle saveVehicle(Vehicle vehicle) {

        validateVehicle(vehicle);

        if (vehicleRepository.existsByRegistrationNumber(
                vehicle.getRegistrationNumber())) {

            throw new IllegalArgumentException(
                    "Vehicle registration number already exists");
        }

        validateDriver(vehicle.getAssignedDriverId());

        if (vehicle.getAssignedDriverId() != null &&
                vehicleRepository.existsByAssignedDriverId(
                        vehicle.getAssignedDriverId())) {

            throw new IllegalArgumentException(
                    "Driver is already assigned to another vehicle");
        }

        if (vehicle.getVehicleStatus() == null) {
            vehicle.setVehicleStatus("AVAILABLE");
        }

        validateStatus(vehicle.getVehicleStatus());

        return vehicleRepository.save(vehicle);
    }

    // Update vehicle details
    public Optional<Vehicle> updateVehicle(
            Long vehicleId, Vehicle updatedVehicle) {

        return vehicleRepository.findById(vehicleId)
                .map(existingVehicle -> {

                    validateVehicle(updatedVehicle);

                    if (vehicleRepository
                            .existsByRegistrationNumberAndVehicleIdNot(
                                    updatedVehicle.getRegistrationNumber(),
                                    vehicleId)) {

                        throw new IllegalArgumentException(
                                "Vehicle registration number already exists");
                    }

                    validateDriver(
                            updatedVehicle.getAssignedDriverId());

                    if (updatedVehicle.getAssignedDriverId() != null &&
                            vehicleRepository
                            .existsByAssignedDriverIdAndVehicleIdNot(
                                    updatedVehicle.getAssignedDriverId(),
                                    vehicleId)) {

                        throw new IllegalArgumentException(
                                "Driver is already assigned to another vehicle");
                    }

                    validateStatus(
                            updatedVehicle.getVehicleStatus());

                    existingVehicle.setRegistrationNumber(
                            updatedVehicle.getRegistrationNumber());

                    existingVehicle.setVehicleType(
                            updatedVehicle.getVehicleType());

                    existingVehicle.setCapacity(
                            updatedVehicle.getCapacity());

                    existingVehicle.setAssignedDriverId(
                            updatedVehicle.getAssignedDriverId());

                    existingVehicle.setVehicleStatus(
                            updatedVehicle.getVehicleStatus());

                    return vehicleRepository.save(existingVehicle);
                });
    }

    // Update vehicle status
    public Optional<Vehicle> updateVehicleStatus(
            Long vehicleId, String vehicleStatus) {

        validateStatus(vehicleStatus);

        return vehicleRepository.findById(vehicleId)
                .map(existingVehicle -> {

                    existingVehicle.setVehicleStatus(vehicleStatus);

                    return vehicleRepository.save(existingVehicle);
                });
    }
}
