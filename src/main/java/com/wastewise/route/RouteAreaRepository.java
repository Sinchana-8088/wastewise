package com.wastewise.route;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RouteAreaRepository
        extends JpaRepository<RouteArea, Long> {

    List<RouteArea> findByRouteIdOrderByStopOrderAsc(Long routeId);

    void deleteByRouteId(Long routeId);
}