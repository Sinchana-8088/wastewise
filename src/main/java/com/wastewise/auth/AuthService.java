package com.wastewise.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            RefreshTokenService refreshTokenService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    public AuthResult login(LoginRequest request) {

        User user = userRepository.findByEmail(
                request.getEmail().trim().toLowerCase())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"));

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account is inactive");
        }

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPasswordHash())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password");
        }

        String accessToken = jwtService.generateAccessToken(
                user.getEmail(),
                user.getRole());

        String refreshToken =
                refreshTokenService.createRefreshToken(user);

        LoginResponse loginResponse = new LoginResponse(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                accessToken,
                "Login successful");

        return new AuthResult(loginResponse, refreshToken);
    }

    public RefreshResult refresh(String oldRefreshToken) {

        String newRefreshToken =
                refreshTokenService.rotateRefreshToken(oldRefreshToken);

        User user = refreshTokenService.validateRefreshToken(
                newRefreshToken);

        String newAccessToken = jwtService.generateAccessToken(
                user.getEmail(),
                user.getRole());

        RefreshTokenResponse response = new RefreshTokenResponse(
                newAccessToken,
                "Session refreshed successfully");

        return new RefreshResult(response, newRefreshToken);
    }

    public void logout(String refreshToken) {
        refreshTokenService.revokeRefreshToken(refreshToken);
    }
    public void revokeAllUserSessions(Long userId) {

        refreshTokenService.revokeAllUserTokens(userId);
    }
}