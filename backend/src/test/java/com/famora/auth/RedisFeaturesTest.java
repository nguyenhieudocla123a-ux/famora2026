package com.famora.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.famora.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;

/** Phase 8: Redis-backed JWT blacklist on logout, rate limiting on login/join, and lunar month caching. */
class RedisFeaturesTest extends IntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    StringRedisTemplate redis;

    @Test
    @DisplayName("Logout đưa access token vào blacklist Redis: gọi lại ngay lập tức bị 401")
    void logoutBlacklistsAccessTokenImmediately() throws Exception {
        String email = uniqueEmail();
        register(email, "matkhau123");
        String loginBody = login(email, "matkhau123").andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString();
        String access = JsonPath.read(loginBody, "$.accessToken");
        String refresh = JsonPath.read(loginBody, "$.refreshToken");

        mvc.perform(get("/api/users/me").header("Authorization", "Bearer " + access))
                .andExpect(status().isOk());

        mvc.perform(post("/api/auth/logout")
                .header("Authorization", "Bearer " + access)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refreshToken\": \"" + refresh + "\"}"))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/users/me").header("Authorization", "Bearer " + access))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Đăng nhập sai 5 lần liên tiếp bị khoá tạm 429 TOO_MANY_REQUESTS")
    void loginRateLimitsAfterFiveFailures() throws Exception {
        String email = uniqueEmail();
        register(email, "matkhau123");

        for (int i = 0; i < 5; i++) {
            login(email, "saimatkhau").andExpect(status().isUnauthorized());
        }

        login(email, "matkhau123")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("TOO_MANY_REQUESTS"));
    }

    @Test
    @DisplayName("Nhập sai mã mời 5 lần liên tiếp bị giới hạn 429 TOO_MANY_REQUESTS")
    void joinFamilyRateLimitsAfterFiveFailures() throws Exception {
        String email = uniqueEmail();
        register(email, "matkhau123");
        String loginBody = login(email, "matkhau123").andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString();
        String access = JsonPath.read(loginBody, "$.accessToken");

        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/families/join")
                    .header("Authorization", "Bearer " + access)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"code\": \"BADCODE" + i + "\"}"))
                    .andExpect(status().isNotFound());
        }

        mvc.perform(post("/api/families/join")
                .header("Authorization", "Bearer " + access)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\": \"BADCODE9\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("TOO_MANY_REQUESTS"));
    }

    @Test
    @DisplayName("Lịch tháng âm lịch được cache trong Redis")
    void lunarMonthIsCachedInRedis() throws Exception {
        String email = uniqueEmail();
        register(email, "matkhau123");
        String loginBody = login(email, "matkhau123").andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString();
        String access = JsonPath.read(loginBody, "$.accessToken");

        redis.delete("famora:cache:lunar-month-v2::2026-11");

        String first = mvc.perform(get("/api/calendar/month?year=2026&month=11")
                .header("Authorization", "Bearer " + access))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cells.length()").value(42))
                .andReturn().getResponse().getContentAsString();

        assertThat(redis.hasKey("famora:cache:lunar-month-v2::2026-11")).isTrue();

        String second = mvc.perform(get("/api/calendar/month?year=2026&month=11")
                .header("Authorization", "Bearer " + access))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertThat(second).isEqualTo(first);
    }

    private static String uniqueEmail() {
        return "r" + UUID.randomUUID().toString().substring(0, 8) + "@famora.example";
    }

    private void register(String email, String password) throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "password": "%s", "fullName": "Test Redis"}
                """.formatted(email, password))).andExpect(status().isCreated());
    }

    private org.springframework.test.web.servlet.ResultActions login(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("""
                {"email": "%s", "password": "%s"}
                """.formatted(email, password)));
    }
}
