
package com.wastewise.user;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.area.AreaRepository;
import com.wastewise.auth.AuthService;
import com.wastewise.auth.RefreshToken;
import com.wastewise.auth.RefreshTokenRepository;
import com.wastewise.complaint.ComplaintRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final AreaRepository areaRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;
    private final ComplaintRepository complaintRepository;
    private final RefreshTokenRepository refreshTokenRepository;

    public UserService(
            UserRepository userRepository,
            AreaRepository areaRepository,
            PasswordEncoder passwordEncoder,
            AuthService authService,
            ComplaintRepository complaintRepository,
            RefreshTokenRepository refreshTokenRepository) {

        this.userRepository = userRepository;
        this.areaRepository = areaRepository;
        this.passwordEncoder = passwordEncoder;
        this.authService = authService;
        this.complaintRepository = complaintRepository;
        this.refreshTokenRepository = refreshTokenRepository;
    }

    // Validate password strength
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

        if (!password.matches(".*[0-9].*")) {
            throw new IllegalArgumentException(
                    "Password must contain at least one number");
        }

        if (!password.matches(".*[^a-zA-Z0-9].*")) {
            throw new IllegalArgumentException(
                    "Password must contain at least one special character");
        }
    }

    // Check whether the role is valid
    private void validateRole(String role) {

        if (role == null ||
                !(role.equals("ADMIN") ||
                  role.equals("DRIVER") ||
                  role.equals("CITIZEN"))) {

            throw new IllegalArgumentException(
                    "Invalid role. Use ADMIN, DRIVER or CITIZEN");
        }
    }

    // Check whether the area exists
    private void validateArea(Long areaId) {

        if (areaId != null && !areaRepository.existsById(areaId)) {
            throw new IllegalArgumentException("Area not found");
        }
    }

    // Get all users
    public List<UserResponse> getAllUsers() {

        return userRepository.findAll()
                .stream()
                .map(UserResponse::new)
                .toList();
    }

    // Get user by ID
    public Optional<UserResponse> getUserById(Long userId) {

        return userRepository.findById(userId)
                .map(UserResponse::new);
    }

    // Disable user creation through User Management
    public UserResponse saveUser(UserRequest request) {

        throw new IllegalArgumentException(
                "User creation is not allowed through User Management. " +
                "Citizens must register through Citizen Registration. " +
                "Drivers must be created through Driver Management. " +
                "Only one Admin account is permitted.");
    }

    // Update user details
    public Optional<UserResponse> updateUser(
            Long userId,
            UserRequest request) {

        return userRepository.findById(userId).map(existingUser -> {

            validateRole(request.getRole());
            validateArea(request.getAreaId());

            String oldRole = existingUser.getRole();
            String newRole = request.getRole();

            boolean roleChanged = !oldRole.equals(newRole);

            // Prevent creating or removing Admin roles
            if (roleChanged &&
                    ("ADMIN".equals(oldRole) ||
                     "ADMIN".equals(newRole))) {

                throw new IllegalArgumentException(
                        "Admin roles cannot be changed through User Management.");
            }

            // Prevent Driver role changes through User Management
            if (roleChanged &&
                    ("DRIVER".equals(oldRole) ||
                     "DRIVER".equals(newRole))) {

                throw new IllegalArgumentException(
                        "Driver roles can only be managed through Driver Management.");
            }

            if (request.getFullName() == null ||
                    request.getFullName().isBlank()) {

                throw new IllegalArgumentException("Full name is required");
            }

            if (request.getEmail() == null ||
                    request.getEmail().isBlank()) {

                throw new IllegalArgumentException("Email is required");
            }

            if (userRepository.existsByEmailAndUserIdNot(
                    request.getEmail(), userId)) {

                throw new IllegalArgumentException("Email already exists");
            }

            if (request.getPhone() != null &&
                    !request.getPhone().isBlank() &&
                    userRepository.existsByPhoneAndUserIdNot(
                            request.getPhone(), userId)) {

                throw new IllegalArgumentException(
                        "Phone number already exists");
            }

            boolean passwordChanged =
                    request.getPassword() != null &&
                    !request.getPassword().isBlank();

            existingUser.setFullName(request.getFullName());
            existingUser.setEmail(request.getEmail());
            existingUser.setPhone(request.getPhone());
            existingUser.setAreaId(request.getAreaId());

            if (passwordChanged) {

                validatePassword(request.getPassword());

                existingUser.setPasswordHash(
                        passwordEncoder.encode(request.getPassword()));
            }

            User savedUser = userRepository.save(existingUser);

            if (passwordChanged || roleChanged) {
                authService.revokeAllUserSessions(userId);
            }

            return new UserResponse(savedUser);
        });
    }

    // Activate or deactivate a user
    public Optional<UserResponse> updateUserStatus(
            Long userId,
            Boolean isActive) {

        if (isActive == null) {
            throw new IllegalArgumentException(
                    "Account status is required");
        }

        return userRepository.findById(userId).map(existingUser -> {

            // Do not deactivate the only Admin account
            if (Boolean.FALSE.equals(isActive) &&
                    "ADMIN".equals(existingUser.getRole())) {

                long activeAdminCount = userRepository.findAll()
                        .stream()
                        .filter(user ->
                                "ADMIN".equals(user.getRole()) &&
                                Boolean.TRUE.equals(user.getIsActive()))
                        .count();

                if (activeAdminCount <= 1) {
                    throw new IllegalArgumentException(
                            "The only Admin account cannot be deactivated.");
                }
            }

            existingUser.setIsActive(isActive);

            User savedUser = userRepository.save(existingUser);

            if (Boolean.FALSE.equals(isActive)) {
                authService.revokeAllUserSessions(userId);
            }

            return new UserResponse(savedUser);
        });
    }

    // Permanently delete a citizen account
    @Transactional
    public void deleteCitizen(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        // Only citizen accounts can be deleted here
        if (!"CITIZEN".equals(user.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only citizen accounts can be deleted through User Management.");
        }

        // Preserve citizens who have complaint history
        if (complaintRepository.countByUserId(userId) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This citizen has complaint history. Deactivate the account instead to preserve complaint records.");
        }

        // Remove refresh tokens before deleting the account
        List<RefreshToken> tokens =
                refreshTokenRepository.findByUserId(userId);

        refreshTokenRepository.deleteAll(tokens);

        userRepository.delete(user);
    }

    // Get user by email
    public Optional<UserResponse> getUserByEmail(String email) {

        return userRepository.findByEmail(email)
                .map(UserResponse::new);
    }
}
