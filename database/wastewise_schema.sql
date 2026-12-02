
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
