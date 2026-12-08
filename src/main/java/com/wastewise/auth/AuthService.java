package com.wastewise.auth;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@Service
public class AuthService {

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;
	private final RefreshTokenService refreshTokenService;

	public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService,
			RefreshTokenService refreshTokenService) {

		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
		this.refreshTokenService = refreshTokenService;
	}

	@Transactional
	public AuthResult login(LoginRequest request) {

		boolean hasEmail = request.getEmail() != null && !request.getEmail().isBlank();

		boolean hasPhone = request.getPhone() != null && !request.getPhone().isBlank();

		// Exactly one login identifier must be supplied.
		if (hasEmail == hasPhone) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide either email or phone number");
		}

		User user;

		if (hasEmail) {

			// Email login is exclusively for Admin.
			String email = request.getEmail().trim().toLowerCase(java.util.Locale.ROOT);

			user = userRepository.findByEmail(email).filter(account -> "ADMIN".equals(account.getRole())).orElseThrow(
					() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

		} else {

			// Phone login is exclusively for Driver and Citizen.
			String phone = request.getPhone().trim();

			user = userRepository.findByPhone(phone)
					.filter(account -> "DRIVER".equals(account.getRole()) || "CITIZEN".equals(account.getRole()))
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
							"Invalid phone number or password"));
		}

		if (!Boolean.TRUE.equals(user.getIsActive())) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is inactive");
		}

		if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {

			throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid login credentials");
		}

		// Preserve existing Admin session restoration behaviour.
		if ("ADMIN".equals(user.getRole())) {

			User lockedUser = userRepository.findByUserIdForUpdate(user.getUserId())
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User account not found"));

			lockedUser.setAdminRestorationCount(0);
			userRepository.save(lockedUser);

			refreshTokenService.revokeAllUserTokens(lockedUser.getUserId());

			user = lockedUser;
		}

		// Keep email as JWT subject for compatibility with
		// CustomUserDetailsService and existing authenticated APIs.
		String accessToken = jwtService.generateAccessToken(user.getEmail(), user.getRole());

		String refreshToken = refreshTokenService.createRefreshToken(user, request.isRememberMe());

		LocalDateTime expiresAt = refreshTokenService.getRefreshTokenExpiry(refreshToken);

		LoginResponse loginResponse = new LoginResponse(user.getUserId(), user.getFullName(), user.getEmail(),
				user.getRole(), accessToken, "Login successful");

		return new AuthResult(loginResponse, refreshToken, expiresAt);
	}

	public RefreshResult refresh(String oldRefreshToken) {

		String newRefreshToken = refreshTokenService.rotateRefreshToken(oldRefreshToken);

		User user = refreshTokenService.validateRefreshToken(newRefreshToken);

		String newAccessToken = jwtService.generateAccessToken(user.getEmail(), user.getRole());

		RefreshTokenResponse response = new RefreshTokenResponse(newAccessToken, "Session refreshed successfully");

		LocalDateTime expiresAt = refreshTokenService.getRefreshTokenExpiry(newRefreshToken);

		return new RefreshResult(response, newRefreshToken, expiresAt);
	}

	public RefreshResult renew(String oldRefreshToken) {

		String newRefreshToken = refreshTokenService.renewRefreshToken(oldRefreshToken);

		User user = refreshTokenService.validateRefreshToken(newRefreshToken);

		String newAccessToken = jwtService.generateAccessToken(user.getEmail(), user.getRole());

		RefreshTokenResponse response = new RefreshTokenResponse(newAccessToken, "Access token renewed successfully");

		LocalDateTime expiresAt = refreshTokenService.getRefreshTokenExpiry(newRefreshToken);

		return new RefreshResult(response, newRefreshToken, expiresAt);
	}

	public void logout(String refreshToken) {
		refreshTokenService.revokeRefreshToken(refreshToken);
	}

	public void revokeAllUserSessions(Long userId) {
		refreshTokenService.revokeAllUserTokens(userId);
	}
}