
package com.wastewise.route;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.area.Area;
import com.wastewise.area.AreaRepository;
import com.wastewise.driver.Driver;
import com.wastewise.driver.DriverRepository;
import com.wastewise.schedule.ScheduleRepository;
import com.wastewise.vehicle.Vehicle;
import com.wastewise.vehicle.VehicleRepository;
import com.wastewise.ward.WardRepository;

@Service
public class RouteService {

    private final RouteRepository routeRepository;
    private final RouteAreaRepository routeAreaRepository;
    private final WardRepository wardRepository;
    private final AreaRepository areaRepository;
    private final VehicleRepository vehicleRepository;
    private final DriverRepository driverRepository;
    private final ScheduleRepository scheduleRepository;

    public RouteService(
            RouteRepository routeRepository,
            RouteAreaRepository routeAreaRepository,
            WardRepository wardRepository,
            AreaRepository areaRepository,
            VehicleRepository vehicleRepository,
            DriverRepository driverRepository,
            ScheduleRepository scheduleRepository) {

        this.routeRepository = routeRepository;
        this.routeAreaRepository = routeAreaRepository;
        this.wardRepository = wardRepository;
        this.areaRepository = areaRepository;
        this.vehicleRepository = vehicleRepository;
        this.driverRepository = driverRepository;
        this.scheduleRepository = scheduleRepository;
    }

    // GET ALL ROUTES
    @Transactional(readOnly = true)
    public List<RouteResponse> getAllRoutes() {

        return routeRepository.findAll()
                .stream()
                .map(this::buildResponse)
                .toList();
    }

    // GET ROUTE BY ID
    @Transactional(readOnly = true)
    public RouteResponse getRouteById(Long routeId) {

        Route route = findRoute(routeId);

        return buildResponse(route);
    }

    // CREATE ROUTE
    @Transactional
    public RouteResponse createRoute(RouteRequest request) {

        validateRoute(request, null);

        Route route = new Route();

        route.setRouteName(request.routeName());
        route.setWardId(request.wardId());
        route.setVehicleId(request.vehicleId());
        route.setDriverId(request.driverId());
        route.setIsActive(true);

        Route savedRoute = routeRepository.save(route);

        saveRouteAreas(savedRoute.getRouteId(), request.areaIds());

        return buildResponse(savedRoute);
    }

    // UPDATE ROUTE
    @Transactional
    public RouteResponse updateRoute(Long routeId, RouteRequest request) {

        Route route = findRoute(routeId);

        validateRoute(request, routeId);

        route.setRouteName(request.routeName());
        route.setWardId(request.wardId());
        route.setVehicleId(request.vehicleId());
        route.setDriverId(request.driverId());

        Route updatedRoute = routeRepository.save(route);

        // Delete existing route areas
        routeAreaRepository.deleteByRouteId(routeId);

        // Execute pending database deletions immediately
        routeAreaRepository.flush();

        // Insert updated route areas
        saveRouteAreas(routeId, request.areaIds());

        return buildResponse(updatedRoute);
    }

    // ACTIVATE OR DEACTIVATE ROUTE
    @Transactional
    public RouteResponse updateRouteStatus(Long routeId, Boolean isActive) {

        Route route = findRoute(routeId);

        if (isActive == null) {
            throw new IllegalArgumentException("Route status is required");
        }

        if (isActive) {

            validateAssignment(
                    route.getWardId(),
                    route.getVehicleId(),
                    route.getDriverId(),
                    routeId
            );

            List<RouteArea> areas =
                    routeAreaRepository.findByRouteIdOrderByStopOrderAsc(routeId);

            if (areas.isEmpty()) {
                throw new IllegalArgumentException(
                        "Add at least one area before activating the route"
                );
            }
        }

        route.setIsActive(isActive);

        return buildResponse(routeRepository.save(route));
    }

    // PERMANENTLY DELETE ROUTE
    @Transactional
    public void deleteRoute(Long routeId) {

        // Check whether the route exists
        Route route = findRoute(routeId);

        // Protect weekly schedules and their associated service-run history
        boolean hasSchedules = scheduleRepository.existsByRouteId(routeId);

        if (hasSchedules) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This route cannot be permanently deleted because it has weekly schedules or service history. Deactivate the route instead."
            );
        }

        // Delete associated route-area records first
        routeAreaRepository.deleteByRouteId(routeId);

        routeAreaRepository.flush();

        // Permanently delete the route
        routeRepository.delete(route);
    }

    // VALIDATE ROUTE DETAILS
    private void validateRoute(RouteRequest request, Long currentRouteId) {

        if (request.routeName() == null || request.routeName().isBlank()) {
            throw new IllegalArgumentException("Route name is required");
        }

        if (request.areaIds() == null || request.areaIds().isEmpty()) {
            throw new IllegalArgumentException(
                    "A route must contain at least one area"
            );
        }

        Set<Long> uniqueAreaIds = new HashSet<>(request.areaIds());

        if (uniqueAreaIds.size() != request.areaIds().size()) {
            throw new IllegalArgumentException(
                    "Duplicate areas are not allowed in a route"
            );
        }

        validateAssignment(
                request.wardId(),
                request.vehicleId(),
                request.driverId(),
                currentRouteId
        );

        for (Long areaId : request.areaIds()) {

            Area area = areaRepository.findById(areaId)
                    .orElseThrow(() ->
                            new IllegalArgumentException("Area not found: " + areaId)
                    );

            if (!area.getWard().getWardId().equals(request.wardId())) {

                throw new IllegalArgumentException(
                        "All route areas must belong to the selected ward"
                );
            }
        }
    }

    // VALIDATE WARD, VEHICLE AND DRIVER
    private void validateAssignment(
            Long wardId,
            Long vehicleId,
            Long driverId,
            Long currentRouteId) {

        if (!wardRepository.existsById(wardId)) {
            throw new IllegalArgumentException("Ward not found");
        }

        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Vehicle not found")
                );

        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Driver not found")
                );

        if (!"ACTIVE".equals(driver.getEmploymentStatus())) {
            throw new IllegalArgumentException(
                    "Only active drivers can be assigned"
            );
        }

        // Prevent assigning one driver to multiple active routes
        boolean driverAlreadyAssigned;

        if (currentRouteId == null) {

            driverAlreadyAssigned =
                    routeRepository.existsByDriverIdAndIsActiveTrue(driverId);

        } else {

            driverAlreadyAssigned =
                    routeRepository.existsByDriverIdAndIsActiveTrueAndRouteIdNot(
                            driverId,
                            currentRouteId
                    );
        }

        if (driverAlreadyAssigned) {
            throw new IllegalArgumentException(
                    "Driver is already assigned to another active route"
            );
        }

        if (!driverId.equals(vehicle.getAssignedDriverId())) {
            throw new IllegalArgumentException(
                    "Selected driver must be assigned to the selected vehicle"
            );
        }

        if ("MAINTENANCE".equals(vehicle.getVehicleStatus())) {
            throw new IllegalArgumentException(
                    "Vehicle is currently under maintenance"
            );
        }

        boolean vehicleAlreadyAssigned;

        if (currentRouteId == null) {

            vehicleAlreadyAssigned =
                    routeRepository.existsByVehicleIdAndIsActiveTrue(vehicleId);

        } else {

            vehicleAlreadyAssigned =
                    routeRepository.existsByVehicleIdAndIsActiveTrueAndRouteIdNot(
                            vehicleId,
                            currentRouteId
                    );
        }

        if (vehicleAlreadyAssigned) {
            throw new IllegalArgumentException(
                    "Vehicle is already assigned to another active route"
            );
        }
    }

    // SAVE ROUTE AREAS IN STOP ORDER
    private void saveRouteAreas(Long routeId, List<Long> areaIds) {

        List<RouteArea> routeAreas = new ArrayList<>();

        for (int i = 0; i < areaIds.size(); i++) {

            RouteArea routeArea = new RouteArea();

            routeArea.setRouteId(routeId);
            routeArea.setAreaId(areaIds.get(i));
            routeArea.setStopOrder(i + 1);

            routeAreas.add(routeArea);
        }

        routeAreaRepository.saveAll(routeAreas);
    }

    // FIND ROUTE
    private Route findRoute(Long routeId) {

        return routeRepository.findById(routeId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Route not found")
                );
    }

    // BUILD API RESPONSE
    private RouteResponse buildResponse(Route route) {

        List<RouteArea> routeAreas =
                routeAreaRepository.findByRouteIdOrderByStopOrderAsc(
                        route.getRouteId()
                );

        List<RouteAreaResponse> areaResponses = routeAreas.stream()
                .map(routeArea -> {

                    Area area = areaRepository.findById(routeArea.getAreaId())
                            .orElseThrow(() ->
                                    new IllegalArgumentException("Area not found")
                            );

                    return new RouteAreaResponse(
                            area.getAreaId(),
                            area.getAreaName(),
                            routeArea.getStopOrder()
                    );
                })
                .toList();

        return new RouteResponse(
                route.getRouteId(),
                route.getRouteName(),
                route.getWardId(),
                route.getVehicleId(),
                route.getDriverId(),
                route.getIsActive(),
                route.getCreatedAt(),
                areaResponses
        );
    }
}
