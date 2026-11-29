package com.famora.common.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/**
 * Tracks logged-out access tokens by their {@code jti} in Redis until their natural expiry,
 * so logging out takes effect immediately instead of waiting up to 15 minutes.
 */
@Service
public class TokenBlacklistService {

    private static final String KEY_PREFIX = "famora:jwt:blacklist:";

    private final StringRedisTemplate redis;
    private final Clock clock;

    public TokenBlacklistService(StringRedisTemplate redis, Clock clock) {
        this.redis = redis;
        this.clock = clock;
    }

    public void blacklist(String jti, Instant expiresAt) {
        if (jti == null || jti.isBlank() || expiresAt == null) {
            return;
        }
        Duration ttl = Duration.between(Instant.now(clock), expiresAt);
        if (!ttl.isNegative() && !ttl.isZero()) {
            redis.opsForValue().set(KEY_PREFIX + jti, "1", ttl);
        }
    }

    public boolean isBlacklisted(String jti) {
        if (jti == null || jti.isBlank()) {
            return false;
        }
        return Boolean.TRUE.equals(redis.hasKey(KEY_PREFIX + jti));
    }
}
