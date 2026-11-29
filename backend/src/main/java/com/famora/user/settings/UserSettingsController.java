package com.famora.user.settings;

import java.time.LocalTime;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.famora.common.security.CurrentUser;
import com.famora.user.settings.UserSettingsService.CalendarView;
import com.famora.user.settings.UserSettingsService.Prefs;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

@RestController
@RequestMapping("/api/users/me/settings")
public class UserSettingsController {

    private final UserSettingsService settings;

    public UserSettingsController(UserSettingsService settings) {
        this.settings = settings;
    }

    @GetMapping
    public Prefs get(@AuthenticationPrincipal Jwt jwt) {
        return settings.get(CurrentUser.id(jwt));
    }

    /** The whole set every time (the settings screen saves everything at once). */
    @PutMapping
    public Prefs update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SettingsRequest req) {
        // reminders go out on the whole minute; seconds are dropped
        LocalTime time = req.remindTime().withSecond(0).withNano(0);
        return settings.update(CurrentUser.id(jwt),
                new Prefs(time, req.deathAnniversaryExtra(), req.notifyNewEvents(), req.calendarView()));
    }

    public record SettingsRequest(
            @NotNull(message = "Chọn giờ nhắc") LocalTime remindTime,
            @NotNull(message = "Thiếu lựa chọn nhắc kỹ ngày giỗ") Boolean deathAnniversaryExtra,
            @NotNull(message = "Thiếu lựa chọn báo sự kiện mới") Boolean notifyNewEvents,
            @NotNull(message = "Chọn lịch hiển thị") CalendarView calendarView) {
    }
}
