
package com.wastewise.tracking;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class VehicleLocationResponse {

    private Long locationId;
    private Long vehicleId;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private BigDecimal speed;
    private LocalDateTime recordedAt;

    public VehicleLocationResponse(VehicleLocation location) {
        this.locationId = location.getLocationId();
        this.vehicleId = location.getVehicleId();
        this.latitude = location.getLatitude();
        this.longitude = location.getLongitude();
        this.speed = location.getSpeed();
        this.recordedAt = location.getRecordedAt();
    }

    public Long getLocationId() {
        return locationId;
    }

    public Long getVehicleId() {
        return vehicleId;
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

    public LocalDateTime getRecordedAt() {
        return recordedAt;
    }
}
