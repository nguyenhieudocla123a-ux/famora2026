package com.famora.common.photo;

import java.util.Base64;
import java.util.Optional;

import com.famora.common.exception.BusinessException;
import com.famora.common.exception.ErrorCode;

/**
 * A photo the app sent as base64 (a shrunk JPEG of a few dozen KB), checked once for every kind of avatar: a person's
 * own photo and a family's photo.
 */
public final class PhotoBytes {

    /** The app sends a shrunk JPEG of a few dozen KB; anything this big is not one of ours. */
    public static final int MAX_BYTES = 1024 * 1024;

    private PhotoBytes() {
    }

    public record Decoded(String contentType, byte[] data) {
    }

    /** Decodes and checks the bytes: 400 PHOTO_INVALID if not a real image, PHOTO_TOO_LARGE above 1 MB. */
    public static Decoded decode(String base64) {
        byte[] bytes;
        try {
            bytes = Base64.getMimeDecoder().decode(base64 == null ? "" : base64);
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.PHOTO_INVALID);
        }
        if (bytes.length > MAX_BYTES) {
            throw new BusinessException(ErrorCode.PHOTO_TOO_LARGE);
        }
        String type = sniff(bytes).orElseThrow(() -> new BusinessException(ErrorCode.PHOTO_INVALID));
        return new Decoded(type, bytes);
    }

    /** The real file type from its first bytes; the name or a declared type could be anything. */
    public static Optional<String> sniff(byte[] b) {
        if (b.length > 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return Optional.of("image/jpeg");
        }
        if (b.length > 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return Optional.of("image/png");
        }
        if (b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return Optional.of("image/webp");
        }
        return Optional.empty();
    }
}
