
package com.wastewise.driver;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface DriverRepository extends JpaRepository<Driver, Long> {

	boolean existsByUserId(Long userId);

	boolean existsByLicenseNumber(String licenseNumber);

	Optional<Driver> findByUserId(Long userId);

	long countByEmploymentStatus(String employmentStatus);

	Optional<Driver> findByDriverIdAndEmploymentStatus(Long driverId, String employmentStatus);
}
