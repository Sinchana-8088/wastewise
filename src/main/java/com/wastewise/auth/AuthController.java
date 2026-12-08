
package com.wastewise.auth;

import java.time.Duration;
import java.time.LocalDateTime;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final boolean secureCookie;
    private final CookieOriginValidator cookieOriginValidator;

    public AuthController(
            AuthService authService,
            CookieOriginValidator cookieOriginValidator,
            @Value("${wastewise.jwt.refresh-cookie-secure:true}")
            boolean secureCookie) {

        this.authService = authService;
        this.cookieOriginValidator = cookieOriginValidator;
        this.secureCookie = secureCookie;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {

        cookieOriginValidator.validate(httpRequest);

        AuthResult result = authService.login(request);

        ResponseCookie refreshCookie = createRefreshCookie(
                result.refreshToken(),
                result.expiresAt());

        return ResponseEntity
                .status(HttpStatus.OK)
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .body(result.loginResponse());
    }

    // Session restoration after reopening or reloading the application.
    // This operation counts toward the Admin restoration limit.
    @PostMapping("/refresh")
    public ResponseEntity<RefreshTokenResponse> refresh(
            @CookieValue(name = "wastewise_refresh", required = false)
            String oldRefreshToken,
            HttpServletRequest request) {

        cookieOriginValidator.validate(request);

        RefreshResult result = authService.refresh(oldRefreshToken);

        ResponseCookie refreshCookie = createRefreshCookie(
                result.refreshToken(),
                result.expiresAt());

        return ResponseEntity
                .ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .body(result.response());
    }

    // Active access-token renewal while the application is already open.
    // This operation does NOT count toward the Admin restoration limit.
    @PostMapping("/renew")
    public ResponseEntity<RefreshTokenResponse> renew(
            @CookieValue(name = "wastewise_refresh", required = false)
            String oldRefreshToken,
            HttpServletRequest request) {

        cookieOriginValidator.validate(request);

        RefreshResult result = authService.renew(oldRefreshToken);

        ResponseCookie refreshCookie = createRefreshCookie(
                result.refreshToken(),
                result.expiresAt());

        return ResponseEntity
                .ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .body(result.response());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = "wastewise_refresh", required = false)
            String refreshToken,
            HttpServletRequest request) {

        cookieOriginValidator.validate(request);

        authService.logout(refreshToken);

        ResponseCookie clearCookie = ResponseCookie
                .from("wastewise_refresh", "")
                .httpOnly(true)
                .secure(secureCookie)
                .path("/api/auth")
                .maxAge(0)
                .sameSite("Lax")
                .build();

        return ResponseEntity
                .noContent()
                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                .build();
    }

    // Keep the browser cookie expiry aligned with database token expiry.
    private ResponseCookie createRefreshCookie(
            String refreshToken,
            LocalDateTime expiresAt) {

        Duration remainingLifetime =
                Duration.between(LocalDateTime.now(), expiresAt);

        if (remainingLifetime.isNegative()
                || remainingLifetime.isZero()) {
            remainingLifetime = Duration.ZERO;
        }

        return ResponseCookie
                .from("wastewise_refresh", refreshToken)
                .httpOnly(true)
                .secure(secureCookie)
                .path("/api/auth")
                .maxAge(remainingLifetime)
                .sameSite("Lax")
                .build();
    }
}
