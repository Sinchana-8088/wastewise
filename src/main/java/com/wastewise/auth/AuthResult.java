
package com.wastewise.auth;

public record AuthResult(
        LoginResponse loginResponse,
        String refreshToken) {
}
