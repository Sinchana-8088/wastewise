
package com.wastewise.scheduleoverride;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ScheduleOverrideRepository
        extends JpaRepository<ScheduleOverride, Long> {

    // Find an override for a particular route and date
    Optional<ScheduleOverride> findByRouteIdAndServiceDate(
            Long routeId,
            LocalDate serviceDate
    );

    // Find all overrides for a particular date
    List<ScheduleOverride> findByServiceDateOrderByRouteIdAsc(
            LocalDate serviceDate
    );

    // Find all overrides for a particular route
    List<ScheduleOverride> findByRouteIdOrderByServiceDateDesc(
            Long routeId
    );

    // Check whether an override already exists
    boolean existsByRouteIdAndServiceDate(
            Long routeId,
            LocalDate serviceDate
    );
}
