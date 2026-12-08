
package com.wastewise.route;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ResponseStatus;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/routes")
public class RouteController {

    private final RouteService routeService;

    public RouteController(RouteService routeService) {
        this.routeService = routeService;
    }

    // GET ALL ROUTES
    @GetMapping
    public List<RouteResponse> getAllRoutes() {
        return routeService.getAllRoutes();
    }

    // GET ROUTE BY ID
    @GetMapping("/{id}")
    public RouteResponse getRouteById(@PathVariable Long id) {
        return routeService.getRouteById(id);
    }

    // CREATE ROUTE
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RouteResponse createRoute(
            @Valid @RequestBody RouteRequest request) {

        return routeService.createRoute(request);
    }

    // UPDATE ROUTE
    @PutMapping("/{id}")
    public RouteResponse updateRoute(
            @PathVariable Long id,
            @Valid @RequestBody RouteRequest request) {

        return routeService.updateRoute(id, request);
    }

    // ACTIVATE OR DEACTIVATE ROUTE
    @PatchMapping("/{id}/status")
    public RouteResponse updateRouteStatus(
            @PathVariable Long id,
            @RequestParam Boolean isActive) {

        return routeService.updateRouteStatus(id, isActive);
    }

    // PERMANENTLY DELETE ROUTE
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRoute(@PathVariable Long id) {

        routeService.deleteRoute(id);
    }
}
