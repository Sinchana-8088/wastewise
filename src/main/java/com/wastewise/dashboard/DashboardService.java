
package com.wastewise.dashboard;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

import com.wastewise.user.UserRepository;
import com.wastewise.user.User;

import com.wastewise.driver.DriverRepository;
import com.wastewise.driver.Driver;

import com.wastewise.vehicle.VehicleRepository;
import com.wastewise.vehicle.Vehicle;

import com.wastewise.route.RouteRepository;
import com.wastewise.complaint.ComplaintRepository;

import com.wastewise.servicerun.ServiceRunRepository;
import com.wastewise.servicerun.ServiceRun;

import com.wastewise.tracking.VehicleLocationRepository;
import com.wastewise.tracking.VehicleLocation;

@Service
public class DashboardService {

	private final UserRepository userRepository;
	private final DriverRepository driverRepository;
	private final VehicleRepository vehicleRepository;
	private final RouteRepository routeRepository;
	private final ComplaintRepository complaintRepository;
	private final ServiceRunRepository serviceRunRepository;
	private final VehicleLocationRepository vehicleLocationRepository;

	public DashboardService(UserRepository userRepository, DriverRepository driverRepository,
			VehicleRepository vehicleRepository, RouteRepository routeRepository,
			ComplaintRepository complaintRepository, ServiceRunRepository serviceRunRepository,
			VehicleLocationRepository vehicleLocationRepository) {

		this.userRepository = userRepository;
		this.driverRepository = driverRepository;
		this.vehicleRepository = vehicleRepository;
		this.routeRepository = routeRepository;
		this.complaintRepository = complaintRepository;
		this.serviceRunRepository = serviceRunRepository;
		this.vehicleLocationRepository = vehicleLocationRepository;
	}

	// Get dashboard summary
	public DashboardSummaryResponse getDashboardSummary() {

		long totalCitizens = userRepository.countByRole("CITIZEN");

		long totalDrivers = driverRepository.countByEmploymentStatus("ACTIVE");

		long totalVehicles = vehicleRepository.count();

		long totalRoutes = routeRepository.countByIsActiveTrue();

		long totalComplaints = complaintRepository.count();

		return new DashboardSummaryResponse(totalCitizens, totalDrivers, totalVehicles, totalRoutes, totalComplaints);
	}

	// Get today's service runs grouped by status
	public TodayServiceRunStatusResponse getTodayServiceRunStatus() {

		LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));

		long planned = serviceRunRepository.countByServiceDateAndRunStatus(today, "PLANNED");
		long ready = serviceRunRepository.countByServiceDateAndRunStatus(today, "READY");
		long inProgress = serviceRunRepository.countByServiceDateAndRunStatus(today, "IN_PROGRESS");
		long delayed = serviceRunRepository.countByServiceDateAndRunStatus(today, "DELAYED");
		long disrupted = serviceRunRepository.countByServiceDateAndRunStatus(today, "DISRUPTED");
		long completed = serviceRunRepository.countByServiceDateAndRunStatus(today, "COMPLETED");
		long cancelled = serviceRunRepository.countByServiceDateAndRunStatus(today, "CANCELLED");

		return new TodayServiceRunStatusResponse(planned, ready, inProgress, delayed, disrupted, completed, cancelled);
	}

	// Get today's active vehicles with their latest GPS locations
	public List<ActiveVehicleResponse> getActiveVehicles() {

		LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));

		List<ServiceRun> activeRuns = serviceRunRepository.findByServiceDateAndRunStatus(today, "IN_PROGRESS");

		List<ActiveVehicleResponse> responseList = new ArrayList<>();

		for (ServiceRun run : activeRuns) {

			Vehicle vehicle = vehicleRepository.findById(run.getVehicleId()).orElse(null);

			Driver driver = driverRepository.findByDriverIdAndEmploymentStatus(run.getDriverId(), "ACTIVE")
					.orElse(null);

			if (vehicle == null || driver == null) {
				continue;
			}

			User driverUser = userRepository.findByUserIdAndRole(driver.getUserId(), "DRIVER").orElse(null);

			String driverName = driverUser != null ? driverUser.getFullName() : null;

			VehicleLocation location = vehicleLocationRepository
					.findFirstByVehicleIdOrderByRecordedAtDesc(vehicle.getVehicleId()).orElse(null);

			ActiveVehicleResponse response = new ActiveVehicleResponse(run.getServiceRunId(), vehicle.getVehicleId(),
					vehicle.getRegistrationNumber(), vehicle.getVehicleType(), driver.getDriverId(), driverName,
					run.getRunStatus(), location != null ? location.getLatitude() : null,
					location != null ? location.getLongitude() : null, location != null ? location.getSpeed() : null,
					location != null ? location.getRecordedAt() : null);

			responseList.add(response);
		}

		return responseList;
	}
	

    // Get complaint counts grouped by status
    public ComplaintStatusSummaryResponse getComplaintStatusSummary() {

        long submitted = complaintRepository.countByStatus("SUBMITTED");

        long inProgress = complaintRepository.countByStatus("IN_PROGRESS");

        long resolved = complaintRepository.countByStatus("RESOLVED");

        return new ComplaintStatusSummaryResponse(
                submitted,
                inProgress,
                resolved
        );
    }

	
}
