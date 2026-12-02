package com.wastewise.route;

import java.time.LocalDateTime;
import java.util.List;

public record RouteResponse(

    Long routeId,
    String routeName,
    Long wardId,
    Long vehicleId,
    Long driverId,
    Boolean isActive,
    LocalDateTime createdAt,
    List<RouteAreaResponse> areas

) {}