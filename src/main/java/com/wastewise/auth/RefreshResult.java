
package com.wastewise.auth;

public record RefreshResult(
        RefreshTokenResponse response,
        String refreshToken) {
}
