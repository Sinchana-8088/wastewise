
package com.wastewise.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;

@Component
public class CookieOriginValidator {

    private final String allowedOrigin;

    public CookieOriginValidator(
            @Value("${wastewise.cors.allowed-origin:http://localhost:5173}")
            String allowedOrigin) {

        this.allowedOrigin = allowedOrigin;
    }

    public void validate(HttpServletRequest request) {

        String origin = request.getHeader("Origin");

        if (origin == null || !allowedOrigin.equals(origin)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Request origin is not allowed");
        }
    }
}
