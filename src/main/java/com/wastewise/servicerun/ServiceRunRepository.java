
package com.wastewise.servicerun;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ServiceRunRepository extends JpaRepository<ServiceRun, Long> {

    boolean existsByScheduleIdAndServiceDate(Long scheduleId, LocalDate serviceDate);

    boolean existsByDriverId(Long driverId);

    Optional<ServiceRun> findByScheduleIdAndServiceDate(
            Long scheduleId,
            LocalDate serviceDate
    );

    List<ServiceRun> findByServiceDateOrderByServiceRunIdAsc(LocalDate serviceDate);

    // Find all daily service runs assigned to a particular driver
    List<ServiceRun> findByDriverIdOrderByServiceDateDescPlannedStartTimeAsc(Long driverId);

    // Find a specific service run assigned to a particular driver
    Optional<ServiceRun> findByServiceRunIdAndDriverId(Long serviceRunId, Long driverId);

    Optional<ServiceRun> findFirstByDriverIdAndVehicleIdAndRunStatusAndServiceDate(
            Long driverId,
            Long vehicleId,
            String runStatus,
            LocalDate serviceDate
    );

    Optional<ServiceRun> findByScheduleIdAndServiceDateAndRunStatus(
            Long scheduleId,
            LocalDate serviceDate,
            String runStatus
    );

    long countByServiceDateAndRunStatus(LocalDate serviceDate, String runStatus);

    List<ServiceRun> findByServiceDateAndRunStatus(LocalDate serviceDate, String runStatus);

    // Find future runs that have not started, for weekly schedule rescheduling
    @Query("""
        SELECT r
        FROM ServiceRun r
        WHERE r.scheduleId = :scheduleId
          AND r.serviceDate >= :effectiveFrom
          AND r.runStatus IN :statuses
          AND r.actualDepartureTime IS NULL
          AND r.actualStartTime IS NULL
          AND r.actualEndTime IS NULL
        """)
    List<ServiceRun> findUnstartedFutureRunsForSchedule(
            @Param("scheduleId") Long scheduleId,
            @Param("effectiveFrom") LocalDate effectiveFrom,
            @Param("statuses") List<String> statuses
    );
}
