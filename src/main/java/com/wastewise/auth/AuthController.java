package com.wastewise.auth;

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

        ResponseCookie refreshCookie = ResponseCookie
                .from("wastewise_refresh", result.refreshToken())
                .httpOnly(true)
                .secure(secureCookie)
                .path("/api/auth")
                .maxAge(30L * 24 * 60 * 60)
                .sameSite("Lax")
                .build();

        return ResponseEntity
                .status(HttpStatus.OK)
                .header(HttpHeaders.SET_COOKIE, refreshCookie.toString())
                .body(result.loginResponse());
    }

    @PostMapping("/refresh")
    public ResponseEntity<RefreshTokenResponse> refresh(
            @CookieValue(name = "wastewise_refresh", required = false)
            String oldRefreshToken,
            HttpServletRequest request) {

        cookieOriginValidator.validate(request);

        RefreshResult result = authService.refresh(oldRefreshToken);

        ResponseCookie refreshCookie = ResponseCookie
                .from("wastewise_refresh", result.refreshToken())
                .httpOnly(true)
                .secure(secureCookie)
                .path("/api/auth")
                .maxAge(30L * 24 * 60 * 60)
                .sameSite("Lax")
                .build();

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
}