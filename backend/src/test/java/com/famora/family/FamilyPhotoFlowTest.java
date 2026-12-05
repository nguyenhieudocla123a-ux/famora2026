package com.famora.family;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Base64;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.famora.support.IntegrationTest;
import com.famora.support.TestApi;

/** The family's own photo: changed by owner/admin only, seen by members only, back to the letter when removed. */
class FamilyPhotoFlowTest extends IntegrationTest {

    static final byte[] JPEG = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16, 'J', 'F', 'I', 'F', 0, 1 };

    @Autowired
    MockMvc mvc;

    TestApi api;
    String owner;
    String member;
    String stranger;
    long familyId;

    @BeforeEach
    void family() throws Exception {
        api = new TestApi(mvc);
        owner = api.newUser("Nguyễn Văn Hùng");
        member = api.newUser("Nguyễn Thị Lan");
        stranger = api.newUser("Người Lạ");
        familyId = ((Number) TestApi.read(api.post(owner, "/api/families",
                "{\"name\": \"Nhà họ Nguyễn\", \"nickname\": \"Bố\"}"), "$.id")).longValue();
        String code = TestApi.read(api.post(owner, "/api/families/" + familyId + "/invitations", "{}"), "$.code");
        api.post(member, "/api/families/join", "{\"code\": \"%s\"}".formatted(code)).andExpect(status().isOk());
    }

    @Test
    @DisplayName("Chủ đổi ảnh: avatarUrl có trong chi tiết và danh sách; thành viên xem được, người ngoài 404")
    void ownerSetsPhotoMembersSeeIt() throws Exception {
        String prefix = "/api/families/" + familyId + "/photo?v=";
        upload(owner, Base64.getEncoder().encodeToString(JPEG))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").value(Matchers.startsWith(prefix)))
                .andExpect(jsonPath("$.myRole").value("OWNER"));

        api.get(member, "/api/families/" + familyId)
                .andExpect(jsonPath("$.avatarUrl").value(Matchers.startsWith(prefix)));
        api.get(member, "/api/families")
                .andExpect(jsonPath("$[0].avatarUrl").value(Matchers.startsWith(prefix)));

        for (String viewer : new String[] { owner, member }) {
            mvc.perform(get("/api/families/" + familyId + "/photo").header("Authorization", "Bearer " + viewer))
                    .andExpect(status().isOk())
                    .andExpect(content().contentType("image/jpeg"))
                    .andExpect(content().bytes(JPEG));
        }
        mvc.perform(get("/api/families/" + familyId + "/photo").header("Authorization", "Bearer " + stranger))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Thành viên thường không đổi/xoá được ảnh (403); người ngoài 404")
    void onlyOwnerOrAdminChangesIt() throws Exception {
        String data = Base64.getEncoder().encodeToString(JPEG);
        upload(member, data).andExpect(status().isForbidden());
        api.delete(member, "/api/families/" + familyId + "/photo").andExpect(status().isForbidden());
        upload(stranger, data).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Không phải ảnh thì 400 PHOTO_INVALID")
    void rejectsNonImages() throws Exception {
        upload(owner, Base64.getEncoder().encodeToString("<html>hi</html>".getBytes()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("PHOTO_INVALID"));
    }

    @Test
    @DisplayName("Xoá ảnh: avatarUrl về null và ảnh không còn")
    void removeGoesBackToLetter() throws Exception {
        upload(owner, Base64.getEncoder().encodeToString(JPEG)).andExpect(status().isOk());
        api.delete(owner, "/api/families/" + familyId + "/photo")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").doesNotExist());
        mvc.perform(get("/api/families/" + familyId + "/photo").header("Authorization", "Bearer " + owner))
                .andExpect(status().isNotFound());
    }

    private ResultActions upload(String who, String data) throws Exception {
        return api.put(who, "/api/families/" + familyId + "/photo", "{\"data\": \"%s\"}".formatted(data));
    }
}
