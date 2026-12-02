package com.wastewise.route;

public record RouteAreaResponse(
    Long areaId,
    String areaName,
    Integer stopOrder
) {}