
package com.wastewise.user;

import java.util.List;
import java.util.Optional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.wastewise.area.AreaRepository;
import com.wastewise.auth.AuthService;
@Service
public class UserService {

    private final UserRepository userRepository;
    private final AreaRepository areaRepository;

    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;

    public UserService(
            UserRepository userRepository,
            AreaRepository areaRepository,
            PasswordEncoder passwordEncoder,
            AuthService authService) {

        this.userRepository = userRepository;
        this.areaRepository = areaRepository;
        this.passwordEncoder = passwordEncoder;
        this.authService = authService;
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

        if (areaId != null &&
                !areaRepository.existsById(areaId)) {

            throw new IllegalArgumentException(
                    "Area not found");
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

    // Register a new user
    public UserResponse saveUser(UserRequest request) {

        if (request.getFullName() == null ||
                request.getFullName().isBlank() ||
                request.getEmail() == null ||
                request.getEmail().isBlank() ||
                request.getPassword() == null ||
                request.getPassword().isBlank()) {

            throw new IllegalArgumentException(
                    "Name, email and password are required");
        }
        validatePassword(request.getPassword());
        validateRole(request.getRole());
        validateArea(request.getAreaId());

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException(
                    "Email already exists");
        }

        if (request.getPhone() != null &&
                !request.getPhone().isBlank() &&
                userRepository.existsByPhone(request.getPhone())) {

            throw new IllegalArgumentException(
                    "Phone number already exists");
        }

        User user = new User();

        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setAreaId(request.getAreaId());
        user.setIsActive(true);

        return new UserResponse(userRepository.save(user));
    }

    // Update user details
    public Optional<UserResponse> updateUser(
            Long userId, UserRequest request) {

        return userRepository.findById(userId)
                .map(existingUser -> {

                    validateRole(request.getRole());
                    validateArea(request.getAreaId());

                    if (request.getEmail() == null ||
                            request.getEmail().isBlank()) {

                        throw new IllegalArgumentException(
                                "Email is required");
                    }

                    if (userRepository.existsByEmailAndUserIdNot(
                            request.getEmail(), userId)) {

                        throw new IllegalArgumentException(
                                "Email already exists");
                    }

                    if (request.getPhone() != null &&
                            !request.getPhone().isBlank() &&
                            userRepository.existsByPhoneAndUserIdNot(
                                    request.getPhone(), userId)) {

                        throw new IllegalArgumentException(
                                "Phone number already exists");
                    }

                    existingUser.setFullName(request.getFullName());
                    existingUser.setEmail(request.getEmail());
                    existingUser.setPhone(request.getPhone());
                    existingUser.setRole(request.getRole());
                    boolean passwordChanged =
                            request.getPassword() != null &&
                            !request.getPassword().isBlank();

                    boolean roleChanged =
                            !existingUser.getRole().equals(request.getRole());

                    existingUser.setAreaId(request.getAreaId());

                    // Change password only when a new one is supplied
                    if (request.getPassword() != null &&
                            !request.getPassword().isBlank()) {

                        validatePassword(request.getPassword());

                        existingUser.setPasswordHash(
                                passwordEncoder.encode(
                                        request.getPassword()));
                    }

                    User savedUser =
                            userRepository.save(existingUser);

                    if (passwordChanged || roleChanged) {
                        authService.revokeAllUserSessions(userId);
                    }

                    return new UserResponse(savedUser);
                });
    }


    // Activate or deactivate a user
    public Optional<UserResponse> updateUserStatus(
            Long userId, Boolean isActive) {

        return userRepository.findById(userId)
                .map(existingUser -> {
                    existingUser.setIsActive(isActive);

                    User savedUser =
                            userRepository.save(existingUser);

                    if (Boolean.FALSE.equals(isActive)) {
                        authService.revokeAllUserSessions(userId);
                    }

                    return new UserResponse(savedUser);
                });
    }
}
