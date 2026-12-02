
-- ============================================
-- WasteWise - Demo Sample Data
-- ============================================

USE wastewise_db;

-- Insert three demo wards
INSERT INTO wards (ward_number, ward_name, description)
VALUES
(1, 'Central Ward', 'Central city residential and commercial area'),
(2, 'North Ward', 'Northern residential area'),
(3, 'South Ward', 'Southern residential area');

-- Insert six areas
INSERT INTO areas (ward_id, area_name, pincode)
VALUES
(1, 'City Centre', '570001'),
(1, 'Market Area', '570002'),
(2, 'Vijayanagar', '570017'),
(2, 'Hootagalli', '570018'),
(3, 'Saraswathipuram', '570009'),
(3, 'Kuvempunagar', '570023');
