
package com.wastewise.dashboard;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

	private final DashboardService dashboardService;

	public DashboardController(DashboardService dashboardService) {
		this.dashboardService = dashboardService;
	}

	@GetMapping("/summary")
	public ResponseEntity<DashboardSummaryResponse> getDashboardSummary() {

		DashboardSummaryResponse response = dashboardService.getDashboardSummary();

		return ResponseEntity.ok(response);
	}

	@GetMapping("/today/service-runs")
	public ResponseEntity<TodayServiceRunStatusResponse> getTodayServiceRunStatus() {

		TodayServiceRunStatusResponse response = dashboardService.getTodayServiceRunStatus();

		return ResponseEntity.ok(response);
	}

	@GetMapping("/active-vehicles")
	public ResponseEntity<List<ActiveVehicleResponse>> getActiveVehicles() {

		List<ActiveVehicleResponse> response = dashboardService.getActiveVehicles();

		return ResponseEntity.ok(response);
	}

	@GetMapping("/complaints/status")
	public ResponseEntity<ComplaintStatusSummaryResponse> getComplaintStatusSummary() {

		ComplaintStatusSummaryResponse response = dashboardService.getComplaintStatusSummary();

		return ResponseEntity.ok(response);
	}

}
