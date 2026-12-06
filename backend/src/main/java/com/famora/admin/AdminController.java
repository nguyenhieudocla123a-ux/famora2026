package com.famora.admin;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.famora.common.security.CurrentUser;
import com.famora.feedback.FeedbackStatus;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService admin;

    public AdminController(AdminService admin) {
        this.admin = admin;
    }

    @GetMapping("/overview")
    public AdminOverviewResponse overview(@AuthenticationPrincipal Jwt jwt) {
        return admin.overview(CurrentUser.id(jwt));
    }

    @GetMapping("/feedback")
    public List<AdminFeedbackItem> listFeedback(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) FeedbackStatus status) {
        return admin.listFeedback(CurrentUser.id(jwt), status);
    }

    @PatchMapping("/feedback/{id}")
    public AdminFeedbackItem updateFeedback(@AuthenticationPrincipal Jwt jwt, @PathVariable long id,
            @Valid @RequestBody UpdateFeedbackStatusRequest req) {
        return admin.updateFeedback(CurrentUser.id(jwt), id, req);
    }

    @GetMapping("/users")
    public List<AdminUserItem> listUsers(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String q) {
        return admin.listUsers(CurrentUser.id(jwt), q);
    }

    @PatchMapping("/users/{id}/status")
    public AdminUserItem updateUserStatus(@AuthenticationPrincipal Jwt jwt, @PathVariable long id,
            @Valid @RequestBody UpdateUserStatusRequest req) {
        return admin.updateUserStatus(CurrentUser.id(jwt), id, req.status());
    }
}
