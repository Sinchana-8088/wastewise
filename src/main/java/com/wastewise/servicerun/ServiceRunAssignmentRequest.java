package com.wastewise.servicerun;

public record ServiceRunAssignmentRequest(
    Long driverId,
    Long vehicleId,
    String description
) {
}