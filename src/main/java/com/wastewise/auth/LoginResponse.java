
package com.wastewise.auth;

public class LoginResponse {

    private Long userId;
    private String fullName;
    private String email;
    private String role;
    private String accessToken;
    private String message;

    public LoginResponse() {
    }

    public LoginResponse(
            Long userId,
            String fullName,
            String email,
            String role,
            String accessToken,
            String message) {

        this.userId = userId;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.accessToken = accessToken;
        this.message = message;
    }

    public Long getUserId() {
        return userId;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getRole() {
        return role;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public String getMessage() {
        return message;
    }
}
