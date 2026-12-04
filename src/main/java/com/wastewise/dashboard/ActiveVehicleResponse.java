
package com.wastewise.dashboard;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class ActiveVehicleResponse {

    private Long serviceRunId;
    private Long vehicleId;
    private String registrationNumber;
    private String vehicleType;
    private Long driverId;
    private String driverName;
    private String runStatus;

    private BigDecimal latitude;
    private BigDecimal longitude;
    private BigDecimal speed;
    private LocalDateTime locationRecordedAt;

    public ActiveVehicleResponse() {
    }

    public ActiveVehicleResponse(
            Long serviceRunId,
            Long vehicleId,
            String registrationNumber,
            String vehicleType,
            Long driverId,
            String driverName,
            String runStatus,
            BigDecimal latitude,
            BigDecimal longitude,
            BigDecimal speed,
            LocalDateTime locationRecordedAt) {

        this.serviceRunId = serviceRunId;
        this.vehicleId = vehicleId;
        this.registrationNumber = registrationNumber;
        this.vehicleType = vehicleType;
        this.driverId = driverId;
        this.driverName = driverName;
        this.runStatus = runStatus;
        this.latitude = latitude;
        this.longitude = longitude;
        this.speed = speed;
        this.locationRecordedAt = locationRecordedAt;
    }

    public Long getServiceRunId() {
        return serviceRunId;
    }

    public Long getVehicleId() {
        return vehicleId;
    }

    public String getRegistrationNumber() {
        return registrationNumber;
    }

    public String getVehicleType() {
        return vehicleType;
    }

    public Long getDriverId() {
        return driverId;
    }

    public String getDriverName() {
        return driverName;
    }

    public String getRunStatus() {
        return runStatus;
    }

    public BigDecimal getLatitude() {
        return latitude;
    }

    public BigDecimal getLongitude() {
        return longitude;
    }

    public BigDecimal getSpeed() {
        return speed;
    }

    public LocalDateTime getLocationRecordedAt() {
        return locationRecordedAt;
    }
}
