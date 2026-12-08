
package com.wastewise.driver;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.auth.AuthService;
import com.wastewise.auth.RefreshTokenRepository;
import com.wastewise.notification.DriverNotificationRepository;
import com.wastewise.route.RouteRepository;
import com.wastewise.servicerun.ServiceRunRepository;
import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@Service
public class DriverService {

    private final DriverRepository driverRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;
    private final RouteRepository routeRepository;
    private final ServiceRunRepository serviceRunRepository;
    private final DriverNotificationRepository notificationRepository;
    private final RefreshTokenRepository refreshTokenRepository;

    public DriverService(
            DriverRepository driverRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthService authService,
            RouteRepository routeRepository,
            ServiceRunRepository serviceRunRepository,
            DriverNotificationRepository notificationRepository,
            RefreshTokenRepository refreshTokenRepository) {

        this.driverRepository = driverRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authService = authService;
        this.routeRepository = routeRepository;
        this.serviceRunRepository = serviceRunRepository;
        this.notificationRepository = notificationRepository;
        this.refreshTokenRepository = refreshTokenRepository;
    }

    private void validatePassword(String password) {
        if (password == null || password.length() < 8
                || !password.matches(".*[A-Z].*")
                || !password.matches(".*[a-z].*")
                || !password.matches(".*[0-9].*")
                || !password.matches(".*[^a-zA-Z0-9].*")) {

            throw new IllegalArgumentException(
                "Password must contain at least 8 characters, "
                + "including uppercase, lowercase, number and symbol");
        }
    }

    public Optional<Driver> getMyDriverProfile(
            Authentication authentication) {

        if (authentication == null || authentication.getName() == null) {
            return Optional.empty();
        }

        Optional<User> userOptional =
                userRepository.findByEmail(authentication.getName());

        if (userOptional.isEmpty()) {
            return Optional.empty();
        }

        User user = userOptional.get();

        if (!"DRIVER".equals(user.getRole())
                || !Boolean.TRUE.equals(user.getIsActive())) {
            return Optional.empty();
        }

        return driverRepository.findByUserId(user.getUserId());
    }

    public List<Driver> getAllDrivers() {
        return driverRepository.findAll();
    }

    public Optional<Driver> getDriverById(Long driverId) {
        return driverRepository.findById(driverId);
    }

    @Transactional
    public Driver registerDriver(DriverRegistrationRequest request) {

        if (request.getFullName() == null || request.getFullName().isBlank()
                || request.getEmail() == null || request.getEmail().isBlank()
                || request.getPhone() == null || request.getPhone().isBlank()
                || request.getLicenseNumber() == null
                || request.getLicenseNumber().isBlank()) {

            throw new IllegalArgumentException(
                "Name, email, phone number and license number are required");
        }

        validatePassword(request.getPassword());

        String name = request.getFullName().trim();
        String email = request.getEmail().trim();
        String phone = request.getPhone().trim();
        String license = request.getLicenseNumber().trim();

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email address already exists");
        }

        if (userRepository.existsByPhone(phone)) {
            throw new IllegalArgumentException("Phone number already exists");
        }

        if (driverRepository.existsByLicenseNumber(license)) {
            throw new IllegalArgumentException("License number already exists");
        }

        User user = new User();
        user.setFullName(name);
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole("DRIVER");
        user.setAreaId(null);
        user.setIsActive(true);

        User savedUser = userRepository.save(user);

        Driver driver = new Driver();
        driver.setUserId(savedUser.getUserId());
        driver.setLicenseNumber(license);
        driver.setEmploymentStatus("ACTIVE");
        driver.setJoiningDate(request.getJoiningDate());

        return driverRepository.save(driver);
    }

    // Update linked User credentials and Driver details together.
    @Transactional
    public Optional<Driver> updateDriver(
            Long driverId, DriverUpdateRequest request) {

        Driver driver = driverRepository.findById(driverId)
                .orElse(null);

        if (driver == null) {
            return Optional.empty();
        }

        User user = userRepository.findById(driver.getUserId())
                .orElseThrow(() -> new IllegalStateException(
                    "Driver's linked user account was not found"));

        if (!"DRIVER".equals(user.getRole())) {
            throw new IllegalStateException(
                "This account is not assigned the DRIVER role");
        }

        if (request.getFullName() == null || request.getFullName().isBlank()
                || request.getEmail() == null || request.getEmail().isBlank()
                || request.getPhone() == null || request.getPhone().isBlank()
                || request.getLicenseNumber() == null
                || request.getLicenseNumber().isBlank()) {

            throw new IllegalArgumentException(
                "Name, email, phone number and license number are required");
        }

        String name = request.getFullName().trim();
        String email = request.getEmail().trim();
        String phone = request.getPhone().trim();
        String license = request.getLicenseNumber().trim();

        if (userRepository.existsByEmailAndUserIdNot(email, user.getUserId())) {
            throw new IllegalArgumentException(
                "Email address is already used by another account");
        }

        if (userRepository.existsByPhoneAndUserIdNot(phone, user.getUserId())) {
            throw new IllegalArgumentException(
                "Phone number is already used by another account");
        }

        if (driverRepository.existsByLicenseNumber(license)
                && !license.equals(driver.getLicenseNumber())) {
            throw new IllegalArgumentException(
                "License number already exists");
        }

        boolean loginDetailsChanged =
                !email.equals(user.getEmail())
                || !phone.equals(user.getPhone());

        user.setFullName(name);
        user.setEmail(email);
        user.setPhone(phone);

        driver.setLicenseNumber(license);
        driver.setJoiningDate(request.getJoiningDate());

        userRepository.save(user);
        Driver savedDriver = driverRepository.save(driver);

        // Force a fresh login if the email or phone number changes.
        if (loginDetailsChanged) {
            authService.revokeAllUserSessions(user.getUserId());
        }

        return Optional.of(savedDriver);
    }

    @Transactional
    public void resetDriverPassword(Long driverId, String newPassword) {

        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Driver not found"));

        User user = userRepository.findById(driver.getUserId())
                .orElseThrow(() -> new IllegalStateException(
                    "Driver's linked user account was not found"));

        if (!"DRIVER".equals(user.getRole())) {
            throw new IllegalStateException(
                "This account is not assigned the DRIVER role");
        }

        validatePassword(newPassword);

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        // Revoke refresh-token sessions after the password reset.
        authService.revokeAllUserSessions(user.getUserId());
    }

    @Transactional
    public void deleteDriver(Long driverId) {

        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Driver not found"));

        Long userId = driver.getUserId();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException(
                    "Driver's linked user account was not found"));

        if (routeRepository.existsByDriverId(driverId)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This driver has route assignment records. "
                + "Deactivate the driver instead to preserve route history.");
        }

        if (serviceRunRepository.existsByDriverId(driverId)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This driver has service-run history. "
                + "Deactivate the driver instead to preserve collection records.");
        }

        if (notificationRepository.existsByUser_UserId(userId)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This driver has notification history. "
                + "Deactivate the driver instead to preserve notifications.");
        }

        // Remove refresh tokens before deleting the linked user account.
        refreshTokenRepository.deleteAll(
                refreshTokenRepository.findByUserId(userId));

        // Delete the driver profile first, then its linked login account.
        driverRepository.delete(driver);
        userRepository.delete(user);
    }

    @Transactional
    public Optional<Driver> updateDriverStatus(
            Long driverId, String employmentStatus) {

        if (!"ACTIVE".equals(employmentStatus)
                && !"INACTIVE".equals(employmentStatus)) {

            throw new IllegalArgumentException(
                "Employment status must be ACTIVE or INACTIVE");
        }

        return driverRepository.findById(driverId).map(existingDriver -> {

            existingDriver.setEmploymentStatus(employmentStatus);

            User user = userRepository.findById(existingDriver.getUserId())
                    .orElseThrow(() -> new IllegalStateException(
                        "Driver's linked user account was not found"));

            boolean isActive = "ACTIVE".equals(employmentStatus);

            user.setIsActive(isActive);
            userRepository.save(user);

            if (!isActive) {
                authService.revokeAllUserSessions(user.getUserId());
            }

            return driverRepository.save(existingDriver);
        });
    }
}
