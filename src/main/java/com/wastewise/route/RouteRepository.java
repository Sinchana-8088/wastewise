package com.wastewise.route;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RouteRepository extends JpaRepository<Route, Long> {

	boolean existsByVehicleIdAndIsActiveTrue(Long vehicleId);

	boolean existsByVehicleIdAndIsActiveTrueAndRouteIdNot(Long vehicleId, Long routeId);

	Optional<Route> findByRouteIdAndIsActiveTrue(Long routeId);
	
	long countByIsActiveTrue();
}