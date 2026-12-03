
package com.wastewise.schedule;

import java.time.LocalTime;

public record ScheduleRequest(
    Long routeId,
    String weekday,
    LocalTime startTime
) {
}
