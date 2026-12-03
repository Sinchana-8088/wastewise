package com.wastewise.servicerun;

import java.time.LocalTime;

public record ServiceRunTimesRequest(
    LocalTime actualDepartureTime,
    LocalTime actualStartTime,
    LocalTime actualEndTime
) {
}