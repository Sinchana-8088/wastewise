package com.wastewise.auth;

import java.time.LocalDateTime;

public record RefreshResult(
        RefreshTokenResponse response,
        String refreshToken,
        LocalDateTime expiresAt) {
}