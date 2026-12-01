package com.famora.user;

import java.util.regex.Pattern;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;

/**
 * Normalises Vietnamese and local phone numbers to a canonical digit form (e.g. "+84 912 345 678" -> "0912345678")
 * so registration, profile editing and SMS password recovery always match the same key.
 */
public final class PhoneNormalizer {

    private static final Pattern VALID_LOCAL = Pattern.compile("^0\\d{8,10}$");

    private PhoneNormalizer() {
    }

    public static String normalize(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_PHONE);
        }
        String cleaned = raw.replaceAll("[\\s.\\-()]", "");
        if (cleaned.startsWith("+84")) {
            cleaned = "0" + cleaned.substring(3);
        } else if (cleaned.startsWith("84") && cleaned.length() >= 11) {
            cleaned = "0" + cleaned.substring(2);
        }
        if (!VALID_LOCAL.matcher(cleaned).matches()) {
            throw new BusinessException(ErrorCode.INVALID_PHONE);
        }
        return cleaned;
    }

    public static String normalizeOrNull(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return normalize(raw);
    }
}
