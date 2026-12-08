
package com.wastewise.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.wastewise.user.User;
import com.wastewise.user.UserRepository;

@Service
public class RefreshTokenService {

    private static final int MAX_ADMIN_RESTORATIONS = 5;
    private static final int REMEMBERED_SESSION_DAYS = 30;
    private static final int NORMAL_SESSION_HOURS = 24;

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final SecureRandom secureRandom = new SecureRandom();

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            UserRepository userRepository) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.userRepository = userRepository;
    }

    // Create a refresh token using the selected session policy
    @Transactional
    public String createRefreshToken(User user, boolean rememberMe) {

        LocalDateTime expiresAt;

        if ("ADMIN".equals(user.getRole())) {
            expiresAt = LocalDateTime.now().plusDays(REMEMBERED_SESSION_DAYS);
        } else if (rememberMe) {
            expiresAt = LocalDateTime.now().plusDays(REMEMBERED_SESSION_DAYS);
        } else {
            expiresAt = LocalDateTime.now().plusHours(NORMAL_SESSION_HOURS);
        }

        return createRefreshToken(user, expiresAt);
    }

    // Preserve compatibility with any existing calls
    @Transactional
    public String createRefreshToken(User user) {
        return createRefreshToken(user, true);
    }

    // Create and save a secure random refresh token
    private String createRefreshToken(User user, LocalDateTime expiresAt) {

        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);

        String rawToken = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUserId(user.getUserId());
        refreshToken.setTokenHash(hashToken(rawToken));
        refreshToken.setExpiresAt(expiresAt);
        refreshToken.setIsRevoked(false);

        refreshTokenRepository.save(refreshToken);

        return rawToken;
    }

    // Retrieve the exact expiry stored for a token
    public LocalDateTime getRefreshTokenExpiry(String rawToken) {

        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token is missing");
        }

        return refreshTokenRepository.findByTokenHash(hashToken(rawToken))
                .map(RefreshToken::getExpiresAt)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Refresh token not found"));
    }

    // Hash refresh tokens before database storage
    public String hashToken(String rawToken) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    rawToken.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(hash);

        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Unable to hash refresh token", ex);
        }
    }

    // Validate a refresh token
    public User validateRefreshToken(String rawToken) {

        if (rawToken == null || rawToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token is missing");
        }

        RefreshToken token = refreshTokenRepository
                .findByTokenHash(hashToken(rawToken))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid refresh token"));

        if (Boolean.TRUE.equals(token.getIsRevoked())
                || !token.getExpiresAt().isAfter(LocalDateTime.now())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token has expired or been revoked");
        }

        User user = userRepository.findById(token.getUserId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User account not found"));

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account is inactive");
        }

        return user;
    }

    // Revoke one refresh token
    @Transactional
    public void revokeRefreshToken(String rawToken) {

        if (rawToken == null || rawToken.isBlank()) {
            return;
        }

        refreshTokenRepository
                .findWithLockByTokenHash(hashToken(rawToken))
                .ifPresent(token -> {
                    token.setIsRevoked(true);
                    refreshTokenRepository.save(token);
                });
    }

    // Revoke all sessions belonging to a user
    @Transactional
    public void revokeAllUserTokens(Long userId) {

        List<RefreshToken> tokens =
                refreshTokenRepository.findByUserId(userId);

        for (RefreshToken token : tokens) {
            token.setIsRevoked(true);
        }

        refreshTokenRepository.saveAll(tokens);
    }

    // Session restoration: counts toward the Admin five-restoration limit.
    @Transactional
    public String rotateRefreshToken(String oldRawToken) {
        return rotateToken(oldRawToken, true);
    }

    // Active session renewal: does not count toward the Admin restoration limit.
    @Transactional
    public String renewRefreshToken(String oldRawToken) {
        return rotateToken(oldRawToken, false);
    }

    // Shared secure token-rotation logic
    private String rotateToken(
            String oldRawToken,
            boolean countAdminRestoration) {

        if (oldRawToken == null || oldRawToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token is missing");
        }

        String tokenHash = hashToken(oldRawToken);

        // First read the token to identify its owner.
        RefreshToken initialToken = refreshTokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid refresh token"));

        // Lock the User row first.
        User user = userRepository
                .findByUserIdForUpdate(initialToken.getUserId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User account not found"));

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account is inactive");
        }

        // Then lock and recheck the refresh token.
        RefreshToken token = refreshTokenRepository
                .findWithLockByTokenHash(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid refresh token"));

        // Confirm that the token still belongs to the locked user.
        if (!token.getUserId().equals(user.getUserId())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid refresh token");
        }

        if (Boolean.TRUE.equals(token.getIsRevoked())
                || !token.getExpiresAt().isAfter(LocalDateTime.now())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Refresh token has expired or been revoked");
        }

        // Only session restoration increments the Admin counter.
        if (countAdminRestoration && "ADMIN".equals(user.getRole())) {

            int currentCount = user.getAdminRestorationCount() == null
                    ? 0
                    : user.getAdminRestorationCount();

            if (currentCount >= MAX_ADMIN_RESTORATIONS) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Admin session restoration limit reached. Please log in again.");
            }

            user.setAdminRestorationCount(currentCount + 1);
            userRepository.save(user);
        }

        // Preserve the original absolute expiry.
        LocalDateTime originalExpiry = token.getExpiresAt();

        token.setIsRevoked(true);
        refreshTokenRepository.save(token);

        return createRefreshToken(user, originalExpiry);
    }
}
