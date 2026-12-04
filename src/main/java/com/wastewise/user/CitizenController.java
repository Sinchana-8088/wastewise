
package com.wastewise.user;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/citizens")
public class CitizenController {

    private final CitizenService citizenService;

    public CitizenController(CitizenService citizenService) {
        this.citizenService = citizenService;
    }

    // Public citizen registration
    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerCitizen(
            @Valid @RequestBody CitizenRegistrationRequest request) {

        UserResponse registeredCitizen =
                citizenService.registerCitizen(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(registeredCitizen);
    }

    // Get the currently logged-in citizen's profile
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMyProfile(
            Authentication authentication) {

        return ResponseEntity.ok(
                citizenService.getMyProfile(authentication));
    }

    // Update the currently logged-in citizen's profile
    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody CitizenProfileRequest request) {

        return ResponseEntity.ok(
                citizenService.updateMyProfile(authentication, request));
    }
}
