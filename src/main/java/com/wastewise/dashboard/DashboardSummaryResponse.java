package com.wastewise.dashboard;

public class DashboardSummaryResponse {

    private long totalCitizens;
    private long activeDrivers;
    private long totalVehicles;
    private long activeRoutes;
    private long totalComplaints;

    public DashboardSummaryResponse() {
    }

    public DashboardSummaryResponse(
            long totalCitizens,
            long activeDrivers,
            long totalVehicles,
            long activeRoutes,
            long totalComplaints) {

        this.totalCitizens = totalCitizens;
        this.activeDrivers = activeDrivers;
        this.totalVehicles = totalVehicles;
        this.activeRoutes = activeRoutes;
        this.totalComplaints = totalComplaints;
    }

    public long getTotalCitizens() {
        return totalCitizens;
    }

    public long getActiveDrivers() {
        return activeDrivers;
    }

    public long getTotalVehicles() {
        return totalVehicles;
    }

    public long getActiveRoutes() {
        return activeRoutes;
    }

    public long getTotalComplaints() {
        return totalComplaints;
    }
}