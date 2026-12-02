package com.wastewise.route;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record RouteRequest(

    @NotBlank
    String routeName,

    @NotNull
    Long wardId,

    @NotNull
    Long vehicleId,

    @NotNull
    Long driverId,

    @NotEmpty
    List<@NotNull Long> areaIds

) {}