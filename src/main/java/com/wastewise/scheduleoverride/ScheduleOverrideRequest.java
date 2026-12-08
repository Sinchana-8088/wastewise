
package com.wastewise.scheduleoverride;

import java.time.LocalDate;
import java.time.LocalTime;

public record ScheduleOverrideRequest(

    Long routeId,

    LocalDate serviceDate,

    LocalTime startTime,

    Long driverId,

    Long vehicleId,

    Boolean isCancelled,

    String description

) {
}
