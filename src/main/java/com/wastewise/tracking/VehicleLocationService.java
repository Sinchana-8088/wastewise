
package com.wastewise.tracking;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.driver.Driver;
import com.wastewise.driver.DriverRepository;
import com.wastewise.servicerun.ServiceRunRepository;
import com.wastewise.user.User;
import com.wastewise.user.UserRepository;
import com.wastewise.vehicle.Vehicle;
import com.wastewise.vehicle.VehicleRepository;
import com.wastewise.area.AreaRepository;
import com.wastewise.route.RouteAreaRepository;
import com.wastewise.route.RouteRepository;
import com.wastewise.schedule.ScheduleRepository;
import com.wastewise.route.RouteArea;
import com.wastewise.route.Route;
import com.wastewise.schedule.Schedule;
import com.wastewise.servicerun.ServiceRun;

@Service
public class VehicleLocationService {

	private static final ZoneId INDIA_ZONE = ZoneId.of("Asia/Kolkata");
	private final VehicleLocationRepository locationRepository;
	private final DriverRepository driverRepository;
	private final VehicleRepository vehicleRepository;
	private final UserRepository userRepository;
	private final ServiceRunRepository serviceRunRepository;
	private final AreaRepository areaRepository;
	private final RouteAreaRepository routeAreaRepository;
	private final RouteRepository routeRepository;
	private final ScheduleRepository scheduleRepository;

	public VehicleLocationService(VehicleLocationRepository locationRepository, DriverRepository driverRepository,
			VehicleRepository vehicleRepository, UserRepository userRepository,
			ServiceRunRepository serviceRunRepository, AreaRepository areaRepository,
			RouteAreaRepository routeAreaRepository, RouteRepository routeRepository,
			ScheduleRepository scheduleRepository) {

		this.locationRepository = locationRepository;
		this.driverRepository = driverRepository;
		this.vehicleRepository = vehicleRepository;
		this.userRepository = userRepository;
		this.serviceRunRepository = serviceRunRepository;
		this.areaRepository = areaRepository;
		this.routeAreaRepository = routeAreaRepository;
		this.routeRepository = routeRepository;
		this.scheduleRepository = scheduleRepository;
	}

	@Transactional
	public VehicleLocationResponse updateLocation(VehicleLocationRequest request) {

		if (request == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "GPS location details are required");
		}

		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

		if (authentication == null || !authentication.isAuthenticated()) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User is not authenticated");
		}

		User user = userRepository.findByEmail(authentication.getName())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User account not found"));
		if (!Boolean.TRUE.equals(user.getIsActive())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Inactive user accounts cannot send GPS updates");
		}

		Driver driver = driverRepository.findByUserId(user.getUserId()).orElseThrow(
				() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "No driver account is linked to this user"));

		if (!"ACTIVE".equals(driver.getEmploymentStatus())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Inactive drivers cannot send GPS updates");
		}

		Vehicle vehicle = vehicleRepository.findByAssignedDriverId(driver.getDriverId()).orElseThrow(
				() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "No vehicle is assigned to this driver"));

		if (!"AVAILABLE".equals(vehicle.getVehicleStatus())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vehicle is not available for GPS tracking");
		}

		// Allow GPS updates only during an active service run.
		serviceRunRepository
				.findFirstByDriverIdAndVehicleIdAndRunStatusAndServiceDate(driver.getDriverId(), vehicle.getVehicleId(),
						"IN_PROGRESS", LocalDate.now(INDIA_ZONE))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN,
						"GPS tracking is allowed only during an active service run"));

		// Save the GPS location.
		VehicleLocation location = new VehicleLocation();

		location.setVehicleId(vehicle.getVehicleId());
		location.setLatitude(request.getLatitude());
		location.setLongitude(request.getLongitude());
		location.setSpeed(request.getSpeed());

		VehicleLocation savedLocation = locationRepository.save(location);

		return new VehicleLocationResponse(savedLocation);
	}

	@Transactional(readOnly = true)
	public CitizenLiveLocationResponse getCitizenLiveLocation() {

		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

		if (authentication == null || !authentication.isAuthenticated()) {
			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User is not authenticated");
		}

		User user = userRepository.findByEmail(authentication.getName())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User account not found"));

		if (!"CITIZEN".equals(user.getRole()) || !Boolean.TRUE.equals(user.getIsActive())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Active citizen account required");
		}

		if (user.getAreaId() == null || !areaRepository.existsById(user.getAreaId())) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Citizen area not found");
		}

		LocalDate today = LocalDate.now(INDIA_ZONE);
		String weekday = today.getDayOfWeek().name();

		List<RouteArea> routeAreas = routeAreaRepository.findByAreaId(user.getAreaId());

		for (RouteArea routeArea : routeAreas) {

			Route route = routeRepository.findByRouteIdAndIsActiveTrue(routeArea.getRouteId()).orElse(null);

			if (route == null) {
				continue;
			}

			List<Schedule> schedules = scheduleRepository.findByRouteIdOrderByScheduleIdAsc(route.getRouteId());

			for (Schedule schedule : schedules) {

				if (!schedule.isActive() || !weekday.equals(schedule.getWeekday())) {
					continue;
				}

				ServiceRun serviceRun = serviceRunRepository
						.findByScheduleIdAndServiceDateAndRunStatus(schedule.getScheduleId(), today, "IN_PROGRESS")
						.orElse(null);

				if (serviceRun == null || serviceRun.getVehicleId() == null || route.getVehicleId() == null
						|| !serviceRun.getVehicleId().equals(route.getVehicleId())) {
					continue;
				}

				VehicleLocation location = locationRepository
						.findFirstByVehicleIdOrderByRecordedAtDesc(serviceRun.getVehicleId()).orElse(null);

				if (location == null || location.getRecordedAt() == null
						|| location.getRecordedAt().isBefore(LocalDateTime.now(INDIA_ZONE).minusMinutes(2))) {
					continue;
				}

				return new CitizenLiveLocationResponse(location);
			}
		}

		throw new ResponseStatusException(HttpStatus.NOT_FOUND,
				"No live collection vehicle is currently available for your area");
	}
}
