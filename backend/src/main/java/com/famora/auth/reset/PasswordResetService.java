package com.famora.auth.reset;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.famora.auth.AuthService;
import com.famora.auth.RefreshTokenService;
import com.famora.auth.reset.OtpDeliveryService.DeliveryResult;
import com.famora.auth.reset.PasswordResetDtos.ForgotPasswordRequest;
import com.famora.auth.reset.PasswordResetDtos.ForgotPasswordResponse;
import com.famora.auth.reset.PasswordResetDtos.ResetPasswordRequest;
import com.famora.auth.reset.PasswordResetDtos.VerifyResetOtpRequest;
import com.famora.auth.reset.PasswordResetOtp.Channel;
import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;
import com.famora.common.security.RateLimiterService;
import com.famora.user.PhoneNormalizer;
import com.famora.user.User;
import com.famora.user.UserRepository;
import com.famora.user.UserStatus;

@Service
public class PasswordResetService {

    private static final Duration OTP_TTL = Duration.ofMinutes(10);
    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final int MAX_REQUESTS_PER_WINDOW = 5;
    private static final Duration REQUEST_WINDOW = Duration.ofMinutes(15);

    private final UserRepository users;
    private final PasswordResetOtpRepository otps;
    private final PasswordEncoder passwords;
    private final RefreshTokenService refreshTokens;
    private final RateLimiterService rateLimiter;
    private final OtpDeliveryService delivery;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public PasswordResetService(
            UserRepository users,
            PasswordResetOtpRepository otps,
            PasswordEncoder passwords,
            RefreshTokenService refreshTokens,
            RateLimiterService rateLimiter,
            OtpDeliveryService delivery,
            Clock clock) {
        this.users = users;
        this.otps = otps;
        this.passwords = passwords;
        this.refreshTokens = refreshTokens;
        this.rateLimiter = rateLimiter;
        this.delivery = delivery;
        this.clock = clock;
    }

    @Transactional
    public ForgotPasswordResponse requestOtp(ForgotPasswordRequest req) {
        Channel channel = req.channel();
        String destination = normalizeDestination(channel, req.destination());
        String rateKey = channel.name() + ":" + destination;
        rateLimiter.checkAllowed("pwd-reset", rateKey, MAX_REQUESTS_PER_WINDOW);
        rateLimiter.recordFailure("pwd-reset", rateKey, REQUEST_WINDOW);

        User user = findActiveUser(channel, destination);
        if (user == null) {
            throw new BusinessException(ErrorCode.RESET_ACCOUNT_NOT_FOUND);
        }

        Instant now = Instant.now(clock);
        for (PasswordResetOtp prev : otps.findByChannelAndDestinationAndConsumedAtIsNull(channel, destination)) {
            prev.consume(now);
            otps.save(prev);
        }

        String code = "%06d".formatted(100_000 + random.nextInt(900_000));
        PasswordResetOtp otp = new PasswordResetOtp(
                user.getId(),
                channel,
                destination,
                passwords.encode(code),
                now.plus(OTP_TTL),
                now);
        otps.saveAndFlush(otp);

        DeliveryResult sent = delivery.deliver(channel, destination, user.getFullName(), code);
        String masked = maskDestination(channel, destination);
        String msg = channel == Channel.EMAIL
                ? "Đã gửi mã xác thực 6 số tới email " + masked
                : "Đã gửi mã xác thực 6 số tới số điện thoại " + masked;

        return new ForgotPasswordResponse(
                msg,
                masked,
                (int) OTP_TTL.toSeconds(),
                sent.deliveryMode(),
                sent.devOtp());
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public void verifyOtp(VerifyResetOtpRequest req) {
        String destination = normalizeDestination(req.channel(), req.destination());
        checkValidOtp(req.channel(), destination, req.otp().trim());
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public void resetPassword(ResetPasswordRequest req) {
        if (AuthService.tooLongForBcrypt(req.newPassword())) {
            throw new BusinessException(ErrorCode.PASSWORD_TOO_LONG);
        }
        String destination = normalizeDestination(req.channel(), req.destination());
        Instant now = Instant.now(clock);
        PasswordResetOtp otp = checkValidOtp(req.channel(), destination, req.otp().trim());

        User user = users.findById(otp.getUserId())
                .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new BusinessException(ErrorCode.RESET_ACCOUNT_NOT_FOUND));

        otp.consume(now);
        otps.save(otp);
        otps.invalidateAllForUser(user.getId(), now);

        user.changePasswordHash(passwords.encode(req.newPassword()));
        users.saveAndFlush(user);
        refreshTokens.revokeAll(user.getId());
    }

    private PasswordResetOtp checkValidOtp(Channel channel, String destination, String rawOtp) {
        Instant now = Instant.now(clock);
        PasswordResetOtp otp = otps
                .findFirstByChannelAndDestinationAndConsumedAtIsNullOrderByCreatedAtDesc(channel, destination)
                .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_OR_EXPIRED_OTP));

        if (!otp.isUsableAt(now, MAX_OTP_ATTEMPTS)) {
            if (otp.getAttempts() >= MAX_OTP_ATTEMPTS) {
                throw new BusinessException(ErrorCode.OTP_MAX_ATTEMPTS);
            }
            throw new BusinessException(ErrorCode.INVALID_OR_EXPIRED_OTP);
        }
        if (!passwords.matches(rawOtp, otp.getCodeHash())) {
            otp.recordFailedAttempt(MAX_OTP_ATTEMPTS, now);
            otps.saveAndFlush(otp);
            if (otp.getAttempts() >= MAX_OTP_ATTEMPTS) {
                throw new BusinessException(ErrorCode.OTP_MAX_ATTEMPTS);
            }
            throw new BusinessException(ErrorCode.INVALID_OR_EXPIRED_OTP);
        }
        return otp;
    }

    private User findActiveUser(Channel channel, String destination) {
        return (channel == Channel.EMAIL ? users.findByEmail(destination) : users.findByPhone(destination))
                .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                .orElse(null);
    }

    private static String normalizeDestination(Channel channel, String raw) {
        if (channel == Channel.EMAIL) {
            if (raw == null || !raw.contains("@")) {
                throw new BusinessException(ErrorCode.VALIDATION_ERROR);
            }
            return raw.trim().toLowerCase(Locale.ROOT);
        }
        return PhoneNormalizer.normalize(raw);
    }

    private static String maskDestination(Channel channel, String dest) {
        if (channel == Channel.EMAIL) {
            int at = dest.indexOf('@');
            if (at <= 2) {
                return dest.charAt(0) + "***" + dest.substring(at);
            }
            return dest.substring(0, 2) + "***" + dest.substring(at);
        }
        if (dest.length() < 7) {
            return "***";
        }
        return dest.substring(0, 3) + "***" + dest.substring(dest.length() - 3);
    }
}
