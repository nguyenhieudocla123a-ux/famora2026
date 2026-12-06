package com.famora.common.idempotency;

import java.time.Duration;
import java.util.function.Supplier;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import tools.jackson.databind.json.JsonMapper;

/**
 * Optional {@code Idempotency-Key} cache backed by Redis so retried create requests (e.g. during mobile
 * network hiccups or Render cold starts) return the original created resource instead of creating duplicates.
 */
@Service
public class IdempotencyService {

    private static final Logger log = LoggerFactory.getLogger(IdempotencyService.class);
    private static final String KEY_PREFIX = "famora:idem:";
    private static final Duration TTL = Duration.ofMinutes(10);
    private static final int MAX_KEY_LENGTH = 128;

    private final StringRedisTemplate redis;
    private final JsonMapper jsonMapper;

    public IdempotencyService(StringRedisTemplate redis, JsonMapper jsonMapper) {
        this.redis = redis;
        this.jsonMapper = jsonMapper;
    }

    public <T> T execute(String scope, long userId, String rawKey, Class<T> responseType, Supplier<T> action) {
        String key = normalise(rawKey);
        if (key == null) {
            return action.get();
        }
        String redisKey = KEY_PREFIX + scope + ":" + userId + ":" + key;
        try {
            String cached = redis.opsForValue().get(redisKey);
            if (cached != null) {
                return jsonMapper.readValue(cached, responseType);
            }
        } catch (Exception ex) {
            log.debug("Idempotency cache read skipped for {}: {}", scope, ex.getMessage());
        }

        T result = action.get();

        try {
            redis.opsForValue().set(redisKey, jsonMapper.writeValueAsString(result), TTL);
        } catch (Exception ex) {
            log.debug("Idempotency cache write skipped for {}: {}", scope, ex.getMessage());
        }
        return result;
    }

    private static String normalise(String rawKey) {
        if (rawKey == null) {
            return null;
        }
        String trimmed = rawKey.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed.length() > MAX_KEY_LENGTH ? trimmed.substring(0, MAX_KEY_LENGTH) : trimmed;
    }
}
