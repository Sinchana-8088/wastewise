
package com.wastewise.schedule;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ScheduleRepository
        extends JpaRepository<Schedule, Long> {

    List<Schedule> findByRouteIdOrderByScheduleIdAsc(Long routeId);
    List<Schedule> findByWeekdayAndIsActiveTrue(String weekday);

    boolean existsByRouteIdAndWeekday(
        Long routeId,
        String weekday
    );

    boolean existsByRouteIdAndWeekdayAndScheduleIdNot(
        Long routeId,
        String weekday,
        Long scheduleId
    );
}
