
package com.wastewise.driver;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
public class DriverService {

    private final DriverRepository driverRepository;

    public DriverService(DriverRepository driverRepository) {
        this.driverRepository = driverRepository;
    }

    // Get all drivers
    public List<Driver> getAllDrivers() {
        return driverRepository.findAll();
    }

    // Get driver by ID
    public Optional<Driver> getDriverById(Long driverId) {
        return driverRepository.findById(driverId);
    }

    // Add a new driver
    public Driver saveDriver(Driver driver) {

        if (driverRepository.existsByUserId(driver.getUserId())) {
            throw new IllegalArgumentException(
                    "This user is already registered as a driver");
        }

        if (driverRepository.existsByLicenseNumber(
                driver.getLicenseNumber())) {
            throw new IllegalArgumentException(
                    "License number already exists");
        }

        return driverRepository.save(driver);
    }

    // Update driver details
    public Optional<Driver> updateDriver(
            Long driverId, Driver updatedDriver) {

        return driverRepository.findById(driverId)
                .map(existingDriver -> {

                    existingDriver.setLicenseNumber(
                            updatedDriver.getLicenseNumber());

                    existingDriver.setEmploymentStatus(
                            updatedDriver.getEmploymentStatus());

                    existingDriver.setJoiningDate(
                            updatedDriver.getJoiningDate());

                    return driverRepository.save(existingDriver);
                });
    }

    // Activate or deactivate a driver
    public Optional<Driver> updateDriverStatus(
            Long driverId, String employmentStatus) {

        return driverRepository.findById(driverId)
                .map(existingDriver -> {

                    existingDriver.setEmploymentStatus(
                            employmentStatus);

                    return driverRepository.save(existingDriver);
                });
    }
}
