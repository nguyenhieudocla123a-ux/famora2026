package com.famora.family;

import java.time.Duration;
import java.util.List;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.famora.common.idempotency.IdempotencyService;
import com.famora.common.photo.PhotoBytes;
import com.famora.common.security.CurrentUser;
import com.famora.family.dto.FamilyRequests;
import com.famora.family.dto.FamilySummary;
import com.famora.family.dto.InvitationResponse;
import com.famora.family.dto.MemberResponse;
import com.famora.person.FamilySampleSeeder;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/families")
public class FamilyController {

    private final FamilyService families;
    private final MemberService members;
    private final InvitationService invitations;
    private final FamilySampleSeeder sampleSeeder;
    private final FamilyPhotoService photos;
    private final IdempotencyService idempotency;

    public FamilyController(FamilyService families, MemberService members, InvitationService invitations,
            FamilySampleSeeder sampleSeeder, FamilyPhotoService photos, IdempotencyService idempotency) {
        this.families = families;
        this.photos = photos;
        this.members = members;
        this.invitations = invitations;
        this.sampleSeeder = sampleSeeder;
        this.idempotency = idempotency;
    }

    // ---- families

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FamilySummary create(@AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody FamilyRequests.CreateFamily req) {
        long userId = CurrentUser.id(jwt);
        return idempotency.execute("family-create", userId, idempotencyKey, FamilySummary.class, () -> {
            FamilySummary created = families.create(userId, req);
            if (Boolean.TRUE.equals(req.seedSample())) {
                sampleSeeder.seedFamily(created.id(), userId);
                return families.get(created.id(), userId);
            }
            return created;
        });
    }

    @GetMapping
    public List<FamilySummary> mine(@AuthenticationPrincipal Jwt jwt) {
        return families.listMine(CurrentUser.id(jwt));
    }

    @GetMapping("/personal")
    public FamilySummary personal(@AuthenticationPrincipal Jwt jwt) {
        return families.getOrCreatePersonal(CurrentUser.id(jwt));
    }

    @GetMapping("/{familyId}")
    public FamilySummary get(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId) {
        return families.get(familyId, CurrentUser.id(jwt));
    }

    @PutMapping("/{familyId}")
    public FamilySummary update(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId,
            @Valid @RequestBody FamilyRequests.UpdateFamily req) {
        return families.update(familyId, CurrentUser.id(jwt), req);
    }

    @DeleteMapping("/{familyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void dissolve(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId) {
        families.dissolve(familyId, CurrentUser.id(jwt));
    }

    // ---- family photo

    /** Base64 of the image file; about 4/3 of 1 MB at most. */
    public record PhotoUpload(@NotBlank(message = "Chưa có ảnh") @Size(max = 1_420_000, message = "Ảnh quá lớn, tối đa 1 MB")
            String data) {
    }

    @PutMapping("/{familyId}/photo")
    public FamilySummary uploadPhoto(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId,
            @Valid @RequestBody PhotoUpload req) {
        return photos.save(familyId, CurrentUser.id(jwt), req.data());
    }

    @DeleteMapping("/{familyId}/photo")
    public FamilySummary removePhoto(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId) {
        return photos.remove(familyId, CurrentUser.id(jwt));
    }

    @GetMapping("/{familyId}/photo")
    public ResponseEntity<byte[]> photo(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId) {
        PhotoBytes.Decoded p = photos.load(familyId, CurrentUser.id(jwt));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(p.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePrivate())
                .body(p.data());
    }

    // ---- members

    @GetMapping("/{familyId}/members")
    public List<MemberResponse> members(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId) {
        return members.list(familyId, CurrentUser.id(jwt));
    }

    @PatchMapping("/{familyId}/members/{memberId}/role")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changeRole(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId, @PathVariable long memberId,
            @Valid @RequestBody FamilyRequests.ChangeRole req) {
        members.changeRole(familyId, CurrentUser.id(jwt), memberId, req.role());
    }

    @DeleteMapping("/{familyId}/members/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId,
            @PathVariable long memberId) {
        members.remove(familyId, CurrentUser.id(jwt), memberId);
    }

    @PostMapping("/{familyId}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId) {
        members.leave(familyId, CurrentUser.id(jwt));
    }

    @PostMapping("/{familyId}/transfer-ownership")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void transferOwnership(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId,
            @Valid @RequestBody FamilyRequests.TransferOwnership req) {
        members.transferOwnership(familyId, CurrentUser.id(jwt), req.memberId());
    }

    // ---- invitations

    @PostMapping("/{familyId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationResponse createInvitation(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId,
            @Valid @RequestBody FamilyRequests.CreateInvitation req) {
        return invitations.create(familyId, CurrentUser.id(jwt), req);
    }

    @GetMapping("/{familyId}/invitations")
    public List<InvitationResponse> invitations(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId) {
        return invitations.listUsable(familyId, CurrentUser.id(jwt));
    }

    @DeleteMapping("/{familyId}/invitations/{invitationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revokeInvitation(@AuthenticationPrincipal Jwt jwt, @PathVariable long familyId,
            @PathVariable long invitationId) {
        invitations.revoke(familyId, CurrentUser.id(jwt), invitationId);
    }

    @PostMapping("/join")
    public FamilySummary join(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody FamilyRequests.Join req) {
        return invitations.join(CurrentUser.id(jwt), req);
    }
}
