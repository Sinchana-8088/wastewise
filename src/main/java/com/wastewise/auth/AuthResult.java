package com.wastewise.auth;

import java.time.LocalDateTime;

public record AuthResult(
        LoginResponse loginResponse,
        String refreshToken,
        LocalDateTime expiresAt) {
}