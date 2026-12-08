package com.wastewise.schedule;

import java.time.LocalTime;

public record CitizenScheduleResponse(
        Long scheduleId,
        Long routeId,
        String routeName,
        Long areaId,
        String areaName,
        String weekday,
        LocalTime startTime
) {
}