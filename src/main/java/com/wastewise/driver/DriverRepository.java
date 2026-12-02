
package com.wastewise.driver;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DriverRepository
        extends JpaRepository<Driver, Long> {

    boolean existsByUserId(Long userId);

    boolean existsByLicenseNumber(String licenseNumber);
}
