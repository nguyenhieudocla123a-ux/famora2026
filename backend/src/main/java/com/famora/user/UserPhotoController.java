package com.famora.user;

import java.time.Duration;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.famora.common.security.CurrentUser;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
public class UserPhotoController {

    private final UserPhotoService photos;

    public UserPhotoController(UserPhotoService photos) {
        this.photos = photos;
    }

    /** Base64 of the image file; about 4/3 of 1 MB at most. */
    public record PhotoUpload(@NotBlank(message = "Chưa có ảnh") @Size(max = 1_420_000, message = "Ảnh quá lớn, tối đa 1 MB")
            String data) {
    }

    @PutMapping("/api/users/me/photo")
    public UserResponse upload(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PhotoUpload req) {
        return photos.save(CurrentUser.id(jwt), req.data());
    }

    @GetMapping("/api/users/{userId}/photo")
    public ResponseEntity<byte[]> photo(@AuthenticationPrincipal Jwt jwt, @PathVariable long userId) {
        UserPhotoService.Photo p = photos.load(CurrentUser.id(jwt), userId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(p.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePrivate())
                .body(p.data());
    }
}
