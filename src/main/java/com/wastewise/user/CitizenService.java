
package com.wastewise.user;

import java.util.Locale;

import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wastewise.area.AreaRepository;

@Service
public class CitizenService {

    private final UserRepository userRepository;
    private final AreaRepository areaRepository;
    private final PasswordEncoder passwordEncoder;

    public CitizenService(
            UserRepository userRepository,
            AreaRepository areaRepository,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.areaRepository = areaRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse registerCitizen(CitizenRegistrationRequest request) {

        if (request.getFullName() == null
                || request.getFullName().isBlank()) {
            throw new IllegalArgumentException("Full name is required");
        }

        if (request.getEmail() == null
                || request.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }

        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email is already registered");
        }

        if (request.getPhone() != null && !request.getPhone().isBlank()) {

            String phone = request.getPhone().trim();

            if (userRepository.existsByPhone(phone)) {
                throw new IllegalArgumentException("Phone number is already registered");
            }
        }

        validatePassword(request.getPassword());

        validateArea(request.getAreaId());

        User user = new User();

        user.setFullName(request.getFullName().trim());
        user.setEmail(email);

        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            user.setPhone(request.getPhone().trim());
        }

        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword()));

        // Public registration always creates a CITIZEN.
        user.setRole("CITIZEN");

        user.setAreaId(request.getAreaId());
        user.setIsActive(true);

        User savedUser = userRepository.save(user);

        return new UserResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public UserResponse getMyProfile(Authentication authentication) {

        User user = getAuthenticatedCitizen(authentication);

        return new UserResponse(user);
    }

    @Transactional
    public UserResponse updateMyProfile(
            Authentication authentication,
            CitizenProfileRequest request) {

        User user = getAuthenticatedCitizen(authentication);

        if (request.getFullName() == null
                || request.getFullName().isBlank()) {
            throw new IllegalArgumentException("Full name is required");
        }

        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            String phone = request.getPhone().trim();

            if (userRepository.existsByPhoneAndUserIdNot(
                    phone, user.getUserId())) {
                throw new IllegalArgumentException("Phone number is already registered");
            }

            user.setPhone(phone);
        }

        validateArea(request.getAreaId());

        user.setFullName(request.getFullName().trim());
        user.setAreaId(request.getAreaId());

        User updatedUser = userRepository.save(user);

        return new UserResponse(updatedUser);
    }

    private User getAuthenticatedCitizen(Authentication authentication) {

        if (authentication == null
                || authentication.getName() == null) {
            throw new IllegalArgumentException("User is not authenticated");
        }

        String email = authentication.getName()
                .trim()
                .toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User account not found"));

        if (!"CITIZEN".equals(user.getRole())) {
            throw new IllegalArgumentException("Citizen account required");
        }

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new IllegalArgumentException("Account is inactive");
        }

        return user;
    }

    private void validatePassword(String password) {

        if (password == null || password.length() < 8) {
            throw new IllegalArgumentException(
                    "Password must contain at least 8 characters");
        }

        if (!password.matches(".*[A-Z].*")) {
            throw new IllegalArgumentException(
                    "Password must contain at least one uppercase letter");
        }

        if (!password.matches(".*[a-z].*")) {
            throw new IllegalArgumentException(
                    "Password must contain at least one lowercase letter");
        }

        if (!password.matches(".*\\d.*")) {
            throw new IllegalArgumentException(
                    "Password must contain at least one number");
        }

        if (!password.matches(".*[^a-zA-Z0-9].*")) {
            throw new IllegalArgumentException(
                    "Password must contain at least one special character");
        }
    }

    private void validateArea(Long areaId) {

        if (areaId != null && !areaRepository.existsById(areaId)) {
            throw new IllegalArgumentException("Selected area does not exist");
        }
    }
}
