package com.famora.auth;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.admin.AdminEmails;
import com.famora.auth.dto.LoginRequest;
import com.famora.auth.dto.RegisterRequest;
import com.famora.auth.dto.TokenResponse;
import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.common.security.RateLimiterService;
import com.famora.common.security.TokenBlacklistService;
import com.famora.common.security.TokenService;
import com.famora.notification.realtime.AdminSyncNotifier;
import com.famora.user.PhoneNormalizer;
import com.famora.user.SystemRole;
import com.famora.user.User;
import com.famora.user.UserRepository;
import com.famora.user.UserResponse;
import com.famora.user.UserStatus;

@Service
public class AuthService {

    /** BCrypt only reads the first 72 bytes; Vietnamese letters take up to 3 bytes each. */
    public static final int BCRYPT_MAX_BYTES = 72;
    private static final int LOGIN_MAX_FAILURES = 5;
    private static final Duration LOGIN_WINDOW = Duration.ofMinutes(15);

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final TokenService accessTokens;
    private final RefreshTokenService refreshTokens;
    private final TokenBlacklistService blacklist;
    private final RateLimiterService rateLimiter;
    private final AdminEmails adminEmails;
    private final AdminSyncNotifier adminSync;
    /** Compared against when the email is unknown, so a wrong email takes as long as a wrong password. */
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder passwords, TokenService accessTokens,
            RefreshTokenService refreshTokens, TokenBlacklistService blacklist, RateLimiterService rateLimiter,
            AdminEmails adminEmails, AdminSyncNotifier adminSync) {
        this.users = users;
        this.passwords = passwords;
        this.accessTokens = accessTokens;
        this.refreshTokens = refreshTokens;
        this.blacklist = blacklist;
        this.rateLimiter = rateLimiter;
        this.adminEmails = adminEmails;
        this.adminSync = adminSync;
        this.dummyHash = passwords.encode("famora-timing-guard");
    }

    @Transactional
    public UserResponse register(RegisterRequest req) {
        if (tooLongForBcrypt(req.password())) {
            throw new BusinessException(ErrorCode.PASSWORD_TOO_LONG);
        }
        String email = normalise(req.email());
        if (users.existsByEmail(email)) {
            throw new BusinessException(ErrorCode.EMAIL_TAKEN);
        }
        String phone = PhoneNormalizer.normalizeOrNull(req.phone());
        if (phone != null && users.existsByPhone(phone)) {
            throw new BusinessException(ErrorCode.PHONE_TAKEN);
        }
        try {
            User user = new User(email, passwords.encode(req.password()), req.fullName().trim());
            user.setPhone(phone);
            User saved = users.saveAndFlush(user);
            adminSync.notifyAdmins();
            return UserResponse.from(saved);
        } catch (DataIntegrityViolationException raced) {
            if (phone != null && users.existsByPhone(phone)) {
                throw new BusinessException(ErrorCode.PHONE_TAKEN);
            }
            throw new BusinessException(ErrorCode.EMAIL_TAKEN);
        }
    }

    /** One answer for "no such email" and "wrong password", so the API never tells which emails exist. */
    @Transactional
    public TokenResponse login(LoginRequest req) {
        String email = normalise(req.email());
        rateLimiter.checkAllowed("login", email, LOGIN_MAX_FAILURES);
        if (tooLongForBcrypt(req.password())) {
            rateLimiter.recordFailure("login", email, LOGIN_WINDOW);
            throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
        }
        User user = users.findByEmail(email).orElse(null);
        // no account, or a Google-only account without a password: still spend the same BCrypt time
        boolean hasPassword = user != null && user.hasPassword();
        boolean matches = passwords.matches(req.password(), hasPassword ? user.getPasswordHash() : dummyHash);
        if (!hasPassword || !matches || user.getStatus() != UserStatus.ACTIVE) {
            rateLimiter.recordFailure("login", email, LOGIN_WINDOW);
            throw new BusinessException(ErrorCode.INVALID_CREDENTIALS);
        }
        rateLimiter.reset("login", email);
        return issueTokens(user);
    }

    /** A fresh session for someone already proven to be {@code user} (password, or Google in GoogleAuthService). */
    @Transactional
    public TokenResponse issueTokens(User user) {
        promoteConfiguredAdmin(user);
        return pair(user, refreshTokens.issue(user.getId()));
    }

    /** New access + refresh pair for a valid refresh token; the old refresh token stops working. */
    @Transactional(noRollbackFor = BusinessException.class)
    public TokenResponse refresh(String refreshToken) {
        RefreshTokenService.Rotated rotated = refreshTokens.rotate(refreshToken);
        User user = users.findById(rotated.userId())
                .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_REFRESH_TOKEN));
        return pair(user, rotated.token());
    }

    /** Ends this device's session and blacklists the current access token until it expires. */
    public void logout(long userId, String jti, Instant accessExpiresAt, String refreshToken) {
        refreshTokens.revoke(refreshToken, userId);
        blacklist.blacklist(jti, accessExpiresAt);
    }

    /**
     * {@code ADMIN_EMAILS} may name an account that did not exist when the backend started, or the operator may
     * have added the email afterwards. Promote it the moment it signs in instead of waiting for a restart.
     */
    private void promoteConfiguredAdmin(User user) {
        if (user.getSystemRole() != SystemRole.ADMIN && adminEmails.contains(user.getEmail())) {
            user.setSystemRole(SystemRole.ADMIN);
            users.saveAndFlush(user);
        }
    }

    private TokenResponse pair(User user, RefreshTokenService.Issued refresh) {
        TokenService.IssuedToken access = accessTokens.issueAccessToken(user.getId(), user.getEmail());
        return TokenResponse.bearer(access.value(), access.expiresAt(), refresh.value(), refresh.expiresAt());
    }

    public static boolean tooLongForBcrypt(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES;
    }

    static String normalise(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
