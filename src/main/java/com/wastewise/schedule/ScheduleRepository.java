
package com.wastewise.schedule;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ScheduleRepository extends JpaRepository<Schedule, Long> {

    List<Schedule> findByRouteIdOrderByScheduleIdAsc(Long routeId);

    List<Schedule> findByWeekdayAndIsActiveTrue(String weekday);

    List<Schedule> findByRouteIdAndIsActiveTrueOrderByScheduleIdAsc(Long routeId);

    boolean existsByRouteId(Long routeId);

    boolean existsByRouteIdAndWeekday(Long routeId, String weekday);

    boolean existsByRouteIdAndWeekdayAndScheduleIdNot(
            Long routeId,
            String weekday,
            Long scheduleId
    );

    // Find schedules that are valid for a particular service date.
    @Query("""
        SELECT s
        FROM Schedule s
        WHERE s.weekday = :weekday
          AND s.isActive = true
          AND s.effectiveFrom <= :serviceDate
          AND (s.effectiveTo IS NULL OR s.effectiveTo >= :serviceDate)
        ORDER BY s.scheduleId ASC
        """)
    List<Schedule> findEffectiveSchedulesForDate(
            @Param("weekday") String weekday,
            @Param("serviceDate") LocalDate serviceDate
    );

    // Check whether another active schedule for the same route and weekday
    // overlaps the requested effective date.
    @Query("""
        SELECT CASE WHEN COUNT(s) > 0 THEN true ELSE false END
        FROM Schedule s
        WHERE s.routeId = :routeId
          AND s.weekday = :weekday
          AND s.isActive = true
          AND (s.effectiveTo IS NULL OR s.effectiveTo >= :effectiveFrom)
          AND (:excludeScheduleId IS NULL OR s.scheduleId <> :excludeScheduleId)
        """)
    boolean existsOverlappingSchedule(
            @Param("routeId") Long routeId,
            @Param("weekday") String weekday,
            @Param("effectiveFrom") LocalDate effectiveFrom,
            @Param("excludeScheduleId") Long excludeScheduleId
    );
}
