
-- =========================================
-- WasteWise Database Schema
-- Smart Municipal Waste Collection System
-- =========================================

CREATE DATABASE IF NOT EXISTS wastewise_db;

USE wastewise_db;

-- 1. WARDS TABLE
CREATE TABLE IF NOT EXISTS wards (
    ward_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ward_number INT NOT NULL UNIQUE,
    ward_name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. AREAS TABLE
CREATE TABLE IF NOT EXISTS areas (
    area_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ward_id BIGINT NOT NULL,
    area_name VARCHAR(100) NOT NULL,
    pincode VARCHAR(10),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_area_ward
    FOREIGN KEY (ward_id)
    REFERENCES wards(ward_id)
);

-- 3. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    user_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(15) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    area_id BIGINT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_user_role
    CHECK (role IN ('ADMIN', 'DRIVER', 'CITIZEN')),

    CONSTRAINT fk_user_area
    FOREIGN KEY (area_id)
    REFERENCES areas(area_id)
);

-- 4. DRIVERS TABLE
CREATE TABLE IF NOT EXISTS drivers (
    driver_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    license_number VARCHAR(50) NOT NULL UNIQUE,
    employment_status VARCHAR(20) DEFAULT 'ACTIVE',
    joining_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_driver_user
    FOREIGN KEY (user_id)
    REFERENCES users(user_id),

    CONSTRAINT chk_driver_status
    CHECK (
        employment_status IN ('ACTIVE', 'INACTIVE', 'ON_LEAVE')
    )
);

-- 5. VEHICLES TABLE
CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    registration_number VARCHAR(20) NOT NULL UNIQUE,
    vehicle_type VARCHAR(50) NOT NULL,
    capacity DECIMAL(10,2),
    assigned_driver_id BIGINT UNIQUE,
    vehicle_status VARCHAR(20) DEFAULT 'AVAILABLE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_vehicle_driver
    FOREIGN KEY (assigned_driver_id)
    REFERENCES drivers(driver_id),

    CONSTRAINT chk_vehicle_status
    CHECK (
        vehicle_status IN ('AVAILABLE', 'IN_USE', 'MAINTENANCE')
    )
);

-- ROUTES TABLE
CREATE TABLE IF NOT EXISTS routes (
    route_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    route_name VARCHAR(100) NOT NULL,
    ward_id BIGINT NOT NULL,
    vehicle_id BIGINT NOT NULL,
    driver_id BIGINT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_route_ward
        FOREIGN KEY (ward_id) REFERENCES wards(ward_id),

    CONSTRAINT fk_route_vehicle
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id),

    CONSTRAINT fk_route_driver
        FOREIGN KEY (driver_id) REFERENCES drivers(driver_id),

    INDEX idx_route_ward (ward_id),
    INDEX idx_route_vehicle_active (vehicle_id, is_active)
);

-- ROUTE AREAS TABLE
CREATE TABLE IF NOT EXISTS route_areas (
    route_area_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    route_id BIGINT NOT NULL,
    area_id BIGINT NOT NULL,
    stop_order INT NOT NULL,

    CONSTRAINT fk_route_area_route
        FOREIGN KEY (route_id) REFERENCES routes(route_id),

    CONSTRAINT fk_route_area_area
        FOREIGN KEY (area_id) REFERENCES areas(area_id),

    CONSTRAINT uq_route_area
        UNIQUE (route_id, area_id),

    CONSTRAINT uq_route_stop_order
        UNIQUE (route_id, stop_order),

    INDEX idx_route_area_area (area_id)
);

-- =========================================
-- 8. WEEKLY SCHEDULES TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS weekly_schedules (
    schedule_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    route_id BIGINT NOT NULL,
    weekday VARCHAR(10) NOT NULL,
    start_time TIME NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_route_weekday
        UNIQUE (route_id, weekday),

    CONSTRAINT fk_schedule_route
        FOREIGN KEY (route_id)
        REFERENCES routes(route_id),

    CONSTRAINT chk_schedule_weekday
        CHECK (
            weekday IN (
                'MONDAY',
                'TUESDAY',
                'WEDNESDAY',
                'THURSDAY',
                'FRIDAY',
                'SATURDAY',
                'SUNDAY'
            )
        )
);

-- =========================================
-- 9. DAILY SERVICE RUNS TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS service_runs (
    service_run_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    schedule_id BIGINT NOT NULL,
    service_date DATE NOT NULL,
    driver_id BIGINT NOT NULL,
    vehicle_id BIGINT NOT NULL,
    planned_start_time TIME NOT NULL,
    actual_departure_time TIME,
    actual_start_time TIME,
    actual_end_time TIME,
    run_status VARCHAR(20) NOT NULL DEFAULT 'PLANNED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT uq_schedule_service_date
        UNIQUE (schedule_id, service_date),

    CONSTRAINT fk_service_run_schedule
        FOREIGN KEY (schedule_id)
        REFERENCES weekly_schedules(schedule_id),

    CONSTRAINT fk_service_run_driver
        FOREIGN KEY (driver_id)
        REFERENCES drivers(driver_id),

    CONSTRAINT fk_service_run_vehicle
        FOREIGN KEY (vehicle_id)
        REFERENCES vehicles(vehicle_id),

    CONSTRAINT chk_service_run_status
        CHECK (
            run_status IN (
                'PLANNED', 'READY', 'DELAYED',
                'IN_PROGRESS', 'COMPLETED',
                'DISRUPTED', 'CANCELLED'
            )
        )
);

-- =========================================
-- 10. SERVICE RUN EVENTS TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS service_run_events (
    event_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    service_run_id BIGINT NOT NULL,
    event_type VARCHAR(40) NOT NULL,
    description VARCHAR(500) NOT NULL,
    reported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_event_service_run
        FOREIGN KEY (service_run_id)
        REFERENCES service_runs(service_run_id),

    CONSTRAINT chk_service_event_type
        CHECK (
            event_type IN (
                'VEHICLE_BREAKDOWN',
                'DRIVER_DELAY',
                'VEHICLE_DEPARTURE_DELAY',
                'OFFICE_DELAY',
                'VEHICLE_REPLACED',
                'DRIVER_REPLACED',
                'OTHER'
            )
        ),

    INDEX idx_service_event_run (service_run_id),
    INDEX idx_service_event_reported (reported_at)
);
