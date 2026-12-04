package com.famora.user;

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

import com.famora.support.IntegrationTest;
import com.famora.support.TestApi;

/** Avatar photo from the camera or the gallery: saved, shown to the family only, dropped when a drawn face is picked. */
class UserPhotoFlowTest extends IntegrationTest {

    static final byte[] JPEG = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16, 'J', 'F', 'I', 'F', 0, 1 };

    @Autowired
    MockMvc mvc;

    TestApi api;
    String owner;
    String member;
    String stranger;
    long ownerId;

    @BeforeEach
    void family() throws Exception {
        api = new TestApi(mvc);
        owner = api.newUser("Nguyễn Văn Hùng");
        member = api.newUser("Nguyễn Thị Lan");
        stranger = api.newUser("Người Lạ");
        long familyId = ((Number) TestApi.read(api.post(owner, "/api/families",
                "{\"name\": \"Nhà họ Nguyễn\", \"nickname\": \"Bố\"}"), "$.id")).longValue();
        String code = TestApi.read(api.post(owner, "/api/families/" + familyId + "/invitations", "{}"), "$.code");
        api.post(member, "/api/families/join", "{\"code\": \"%s\"}".formatted(code)).andExpect(status().isOk());
        ownerId = ((Number) TestApi.read(api.get(owner, "/api/users/me"), "$.id")).longValue();
    }

    @Test
    @DisplayName("Lưu ảnh: avatarUrl trỏ về ảnh; chủ và người nhà xem được, người ngoài thì 404")
    void saveAndShowToFamilyOnly() throws Exception {
        upload(owner, Base64.getEncoder().encodeToString(JPEG))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").value(Matchers.startsWith("/api/users/" + ownerId + "/photo?v=")));

        for (String viewer : new String[] { owner, member }) {
            mvc.perform(get("/api/users/" + ownerId + "/photo").header("Authorization", "Bearer " + viewer))
                    .andExpect(status().isOk())
                    .andExpect(content().contentType("image/jpeg"))
                    .andExpect(content().bytes(JPEG));
        }
        mvc.perform(get("/api/users/" + ownerId + "/photo").header("Authorization", "Bearer " + stranger))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("PHOTO_NOT_FOUND"));
    }

    @Test
    @DisplayName("Không phải ảnh (hoặc base64 hỏng) thì 400 PHOTO_INVALID")
    void rejectsNonImages() throws Exception {
        upload(owner, Base64.getEncoder().encodeToString("<html>hi</html>".getBytes()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("PHOTO_INVALID"));
        upload(owner, "%%%không phải base64%%%")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("PHOTO_INVALID"));
    }

    @Test
    @DisplayName("Đổi sang mặt vẽ sẵn thì ảnh cũ bị xoá")
    void presetDropsPhoto() throws Exception {
        upload(owner, Base64.getEncoder().encodeToString(JPEG)).andExpect(status().isOk());
        api.put(owner, "/api/users/me", "{\"fullName\": \"Nguyễn Văn Hùng\", \"avatarUrl\": \"preset:father\"}")
                .andExpect(status().isOk());
        mvc.perform(get("/api/users/" + ownerId + "/photo").header("Authorization", "Bearer " + owner))
                .andExpect(status().isNotFound());
    }

    private org.springframework.test.web.servlet.ResultActions upload(String who, String data) throws Exception {
        return api.put(who, "/api/users/me/photo", "{\"data\": \"%s\"}".formatted(data));
    }
}
