package com.famora.user.settings;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import com.famora.common.config.ClockConfig;
import com.famora.support.IntegrationTest;
import com.famora.support.TestApi;

/** Personal settings: reminder time, extra death-anniversary reminders, "new event" notices, calendar view. */
class UserSettingsFlowTest extends IntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    JdbcTemplate jdbc;

    TestApi api;
    String owner;
    String member;
    long ownerId;
    long memberId;
    long familyId;
    LocalDate today;

    @BeforeEach
    void family() throws Exception {
        api = new TestApi(mvc);
        owner = api.newUser("Nguyễn Văn Hùng");
        member = api.newUser("Nguyễn Thị Lan");
        familyId = ((Number) TestApi.read(api.post(owner, "/api/families",
                "{\"name\": \"Nhà họ Nguyễn\", \"nickname\": \"Bố\"}"), "$.id")).longValue();
        String code = TestApi.read(api.post(owner, "/api/families/" + familyId + "/invitations", "{}"), "$.code");
        api.post(member, "/api/families/join", "{\"code\": \"%s\"}".formatted(code)).andExpect(status().isOk());
        ownerId = ((Number) TestApi.read(api.get(owner, "/api/users/me"), "$.id")).longValue();
        memberId = ((Number) TestApi.read(api.get(member, "/api/users/me"), "$.id")).longValue();
        today = LocalDate.now(ClockConfig.VIETNAM);
    }

    @Test
    @DisplayName("Chưa lưu gì: mặc định 8:00, không nhắc kỹ, có báo sự kiện mới, lịch dương; lưu rồi đọc lại đúng")
    void defaultsThenSave() throws Exception {
        api.get(owner, "/api/users/me/settings").andExpect(status().isOk())
                .andExpect(jsonPath("$.remindTime").value("08:00:00"))
                .andExpect(jsonPath("$.deathAnniversaryExtra").value(false))
                .andExpect(jsonPath("$.notifyNewEvents").value(true))
                .andExpect(jsonPath("$.calendarView").value("SOLAR"));

        save(owner, "19:00", true, false, "LUNAR");
        api.get(owner, "/api/users/me/settings")
                .andExpect(jsonPath("$.remindTime").value("19:00:00"))
                .andExpect(jsonPath("$.deathAnniversaryExtra").value(true))
                .andExpect(jsonPath("$.notifyNewEvents").value(false))
                .andExpect(jsonPath("$.calendarView").value("LUNAR"));

        api.put(owner, "/api/users/me/settings", "{\"remindTime\": \"06:00\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("Đổi giờ nhắc: nhắc đã lên lịch dời sang giờ mới, chỉ của mình; giờ riêng của sự kiện vẫn giữ")
    void remindTimeMovesMyReminders() throws Exception {
        long eventId = event("FAMILY_EVENT", today.plusDays(10));
        save(owner, "06:30", false, true, "SOLAR");

        assertThat(pending(eventId, ownerId)).containsExactlyInAnyOrder(at(today.plusDays(3), 6, 30),
                at(today.plusDays(9), 6, 30));
        assertThat(pending(eventId, memberId)).as("the member keeps 08:00")
                .containsExactlyInAnyOrder(at(today.plusDays(3), 8, 0), at(today.plusDays(9), 8, 0));
        api.get(owner, reminders(eventId)).andExpect(jsonPath("$.effective.time").value("06:30:00"));

        api.put(owner, reminders(eventId) + "/me", "{\"offsets\": [1], \"time\": \"20:00\"}").andExpect(status().isOk());
        save(owner, "19:00", false, true, "SOLAR");
        assertThat(pending(eventId, ownerId)).as("a time set on the event wins")
                .containsExactly(at(today.plusDays(9), 20, 0));
    }

    @Test
    @DisplayName("Nhắc kỹ ngày giỗ: thêm nhắc trước 7 và 3 ngày cho ngày giỗ, không đụng sự kiện khác, tắt hẳn thì vẫn tắt")
    void deathAnniversaryExtra() throws Exception {
        long gio = event("DEATH_ANNIVERSARY", today.plusDays(20));
        long hop = event("FAMILY_EVENT", today.plusDays(20));
        save(owner, "08:00", true, true, "SOLAR");

        assertThat(pending(gio, ownerId)).containsExactlyInAnyOrder(at(today.plusDays(13), 8, 0),
                at(today.plusDays(17), 8, 0), at(today.plusDays(19), 8, 0));
        api.get(owner, reminders(gio)).andExpect(jsonPath("$.effective.offsets", contains(7, 3, 1)));
        assertThat(pending(hop, ownerId)).hasSize(2);
        assertThat(pending(gio, memberId)).as("only for the one who asked").hasSize(2);

        api.put(owner, reminders(gio) + "/me", "{\"offsets\": []}").andExpect(status().isOk());
        assertThat(pending(gio, ownerId)).as("reminders off stays off").isEmpty();
    }

    @Test
    @DisplayName("Người thân thêm sự kiện: người khác nhận \"Bố đã thêm sự kiện mới\" mở đúng ngày; người tạo và ai tắt thì không")
    void newEventNotice() throws Exception {
        long eventId = event("FAMILY_EVENT", today.plusDays(10));

        api.get(member, "/api/notifications").andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].type").value("NEW_EVENT"))
                .andExpect(jsonPath("$.items[0].title").value("Bố đã thêm sự kiện mới"))
                .andExpect(jsonPath("$.items[0].body").value(org.hamcrest.Matchers.startsWith("Họp mặt: ")))
                .andExpect(jsonPath("$.items[0].refId").value(eventId))
                .andExpect(jsonPath("$.items[0].refDate").value(today.plusDays(10).toString()));
        // the one who added it hears nothing about it (they may have other news, e.g. the member joining)
        api.get(owner, "/api/notifications").andExpect(jsonPath("$.items[?(@.type == 'NEW_EVENT')]").isEmpty());

        save(member, "08:00", false, false, "SOLAR");
        event("FAMILY_EVENT", today.plusDays(12));
        api.get(member, "/api/notifications/unread-count").andExpect(jsonPath("$.count").value(1));
    }

    private long event(String type, LocalDate date) throws Exception {
        return ((Number) TestApi.read(api.post(owner, "/api/families/" + familyId + "/events", """
                {"type": "%s", "title": "Họp mặt", "calendarType": "SOLAR", "solarDate": "%s",
                 "recurrence": "NONE"}
                """.formatted(type, date)).andExpect(status().isCreated()), "$.id")).longValue();
    }

    private void save(String token, String time, boolean extra, boolean newEvents, String view) throws Exception {
        api.put(token, "/api/users/me/settings", """
                {"remindTime": "%s", "deathAnniversaryExtra": %s, "notifyNewEvents": %s, "calendarView": "%s"}
                """.formatted(time, extra, newEvents, view)).andExpect(status().isOk());
    }

    private String reminders(long eventId) {
        return "/api/families/" + familyId + "/events/" + eventId + "/reminders";
    }

    private List<Instant> pending(long eventId, long userId) {
        return jdbc.queryForList("select fire_at from reminder_schedules where event_id = ? and user_id = ? "
                + "and status = 'PENDING'", java.sql.Timestamp.class, eventId, userId)
                .stream().map(java.sql.Timestamp::toInstant).toList();
    }

    private static Instant at(LocalDate day, int hour, int minute) {
        return LocalDateTime.of(day, LocalTime.of(hour, minute)).atZone(ClockConfig.VIETNAM).toInstant();
    }
}
