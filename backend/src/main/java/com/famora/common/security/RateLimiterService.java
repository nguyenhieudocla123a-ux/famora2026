package com.famora.common.security;

import java.time.Duration;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;

/**
 * Simple fixed-window counter in Redis to blunt brute-force attempts on login and invitation codes.
 */
@Service
public class RateLimiterService {

    private static final String KEY_PREFIX = "famora:rl:";

    private final StringRedisTemplate redis;

    public RateLimiterService(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public void checkAllowed(String bucket, String key, int maxAttempts) {
        String raw = redis.opsForValue().get(fullKey(bucket, key));
        if (raw != null && Long.parseLong(raw) >= maxAttempts) {
            throw new BusinessException(ErrorCode.TOO_MANY_REQUESTS);
        }
    }

    public void recordFailure(String bucket, String key, Duration window) {
        String full = fullKey(bucket, key);
        Long count = redis.opsForValue().increment(full);
        if (count != null && count == 1L) {
            redis.expire(full, window);
        }
    }

    public void reset(String bucket, String key) {
        redis.delete(fullKey(bucket, key));
    }

    private static String fullKey(String bucket, String key) {
        return KEY_PREFIX + bucket + ":" + key;
    }
}
