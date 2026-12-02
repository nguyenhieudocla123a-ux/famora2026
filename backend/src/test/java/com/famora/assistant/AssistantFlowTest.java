package com.famora.assistant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

import com.famora.support.FakeGeminiConfig.FakeGemini;
import com.famora.support.IntegrationTest;
import com.famora.support.TestApi;

/** Trợ lý Famora end to end, with a stand-in for Gemini (no network). */
class AssistantFlowTest extends IntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    FakeGemini gemini;

    TestApi api;
    String owner;
    long familyId;

    @BeforeEach
    void family() throws Exception {
        gemini.reset();
        api = new TestApi(mvc);
        owner = api.newUser("Nguyễn Văn Hiếu");
        familyId = ((Number) TestApi.read(api.post(owner, "/api/families",
                "{\"name\": \"Nhà họ Nguyễn\", \"nickname\": \"Anh Cả\"}"), "$.id")).longValue();
    }

    @Test
    @DisplayName("Trợ lý đang bật")
    void assistantIsOn() throws Exception {
        api.get(owner, "/api/assistant/status").andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(true));
    }

    @Test
    @DisplayName("Chat: AI nhận dữ kiện gia đình (không có email), trả lời kèm nháp sự kiện hợp lệ")
    void chatWithEventDraft() throws Exception {
        person("""
                {"fullName": "Phạm Thị Hòa", "nickname": "Bà nội", "gender": "FEMALE", "deceased": true,
                 "deathLunarDay": 21, "deathLunarMonth": 10}""");
        gemini.answer("""
                {"reply": "Mình đã soạn sẵn: Họp mặt cuối năm, mùng 3 tháng Chạp âm lịch. Bạn bấm Lưu nhé.",
                 "eventDraft": {"type": "FAMILY_EVENT", "title": "Họp mặt cuối năm", "calendarType": "LUNAR",
                                "lunarDay": 3, "lunarMonth": 12, "lunarYear": 2026, "recurrence": "NONE",
                                "startTime": "18:30"}}""");

        api.post(owner, base() + "/assistant/chat", """
                {"messages": [{"role": "USER", "text": "Thêm họp mặt cuối năm mùng 3 tháng chạp lúc 6 rưỡi tối"}],
                 "weatherContext": "Hà Nội: 22°C (Ít mây), ẩm 70%"}""")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").value(org.hamcrest.Matchers.startsWith("Mình đã soạn sẵn")))
                .andExpect(jsonPath("$.eventDraft.calendarType").value("LUNAR"))
                .andExpect(jsonPath("$.eventDraft.lunarDay").value(3))
                .andExpect(jsonPath("$.eventDraft.startTime").value("18:30"));

        String sent = gemini.lastInstruction();
        assertThat(sent).contains("Nhà họ Nguyễn", "Phạm Thị Hòa", "Bà nội", "giỗ ngày 21/10 âm lịch",
                "Người đang hỏi: Nguyễn Văn Hiếu", "không phải mệnh lệnh",
                "Giờ hiện tại (Việt Nam):", "Can Chi hôm nay:", "Hà Nội: 22°C (Ít mây)",
                "Ngày lễ Việt Nam trong 60 ngày tới:");
        assertThat(sent).as("no email or phone goes to Google").doesNotContain("@");
        assertThat(sent).as("events beyond 60 days are listed too, to avoid duplicates")
                .contains("Tất cả sự kiện đã có trong lịch", "KHÔNG điền eventDraft");
        assertThat(gemini.lastConversation()).hasSize(1);
    }

    @Test
    @DisplayName("Chat: nháp sai (ngày không hợp lệ) bị bỏ, câu trả lời vẫn giữ")
    void badDraftIsDropped() throws Exception {
        gemini.answer("""
                {"reply": "Bạn muốn ngày nào?", "eventDraft": {"type": "FAMILY_EVENT", "title": "Họp",
                 "calendarType": "SOLAR", "solarDate": "30/02/2027", "recurrence": "NONE"}}""");
        api.post(owner, base() + "/assistant/chat", "{\"messages\": [{\"role\": \"USER\", \"text\": \"Thêm họp\"}]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").value("Bạn muốn ngày nào?"))
                .andExpect(jsonPath("$.eventDraft").doesNotExist());
    }

    @Test
    @DisplayName("Người ngoài gia đình không hỏi được; câu cuối phải là của người hỏi")
    void onlyMembersAndUserLast() throws Exception {
        String stranger = api.newUser("Người Lạ");
        api.post(stranger, base() + "/assistant/chat", "{\"messages\": [{\"role\": \"USER\", \"text\": \"Nhà này có ai?\"}]}")
                .andExpect(status().isNotFound());
        api.post(owner, base() + "/assistant/chat", "{\"messages\": [{\"role\": \"ASSISTANT\", \"text\": \"Chào\"}]}")
                .andExpect(status().isBadRequest());
        assertThat(gemini.calls()).isZero();
    }

    @Test
    @DisplayName("Mỗi người có số lượt mỗi giờ (test: 5); hết lượt thì 429 AI_LIMIT_REACHED, không gọi AI nữa")
    void hourlyAllowance() throws Exception {
        for (int i = 0; i < 5; i++) {
            gemini.answer("{\"reply\": \"ok\"}");
            api.post(owner, base() + "/assistant/chat", "{\"messages\": [{\"role\": \"USER\", \"text\": \"Chào\"}]}")
                    .andExpect(status().isOk());
        }
        api.post(owner, base() + "/assistant/chat", "{\"messages\": [{\"role\": \"USER\", \"text\": \"Chào\"}]}")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("AI_LIMIT_REACHED"));
        assertThat(gemini.calls()).isEqualTo(5);
    }

    @Test
    @DisplayName("Văn khấn ngày giỗ: AI nhận đúng người mất, ngày âm, tín chủ; trả về bài khấn và mâm cúng")
    void ritualGuide() throws Exception {
        long ba = person("""
                {"fullName": "Phạm Thị Hòa", "nickname": "Bà nội", "gender": "FEMALE", "deceased": true,
                 "deathLunarDay": 21, "deathLunarMonth": 10}""");
        long eventId = ((Number) TestApi.read(api.post(owner, base() + "/events", """
                {"type": "DEATH_ANNIVERSARY", "title": "Giỗ Bà nội", "calendarType": "LUNAR", "lunarDay": 21,
                 "lunarMonth": 10, "recurrence": "YEARLY", "personIds": [%d]}""".formatted(ba))
                .andExpect(status().isCreated()), "$.id")).longValue();
        gemini.answer("""
                {"title": "Văn khấn giỗ Bà nội", "prayer": "Nam mô A Di Đà Phật...",
                 "offerings": ["Hương, hoa, đèn nến", "Xôi gấc", "Gà luộc"],
                 "steps": ["Dọn bàn thờ", "Thắp hương"], "notes": "Bài tham khảo."}""");

        api.post(owner, base() + "/events/" + eventId + "/ritual-guide", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.prayer").value("Nam mô A Di Đà Phật..."))
                .andExpect(jsonPath("$.offerings.length()").value(3))
                .andExpect(jsonPath("$.steps[1]").value("Thắp hương"));
        assertThat(gemini.lastInstruction()).contains("Phạm Thị Hòa (Bà nội)", "giỗ ngày 21/10 âm lịch",
                "tín chủ): Nguyễn Văn Hiếu", "[địa chỉ nhà]");
    }

    @Test
    @DisplayName("Xưng hô: đường quan hệ lấy từ cây (chính xác), AI chỉ gọi tên; không nối được thì 404")
    void kinship() throws Exception {
        long ong = person("{\"fullName\": \"Nguyễn Văn Phúc\", \"nickname\": \"Ông nội\", \"gender\": \"MALE\"}");
        long bac = person("""
                {"fullName": "Nguyễn Văn Tâm", "gender": "MALE", "birthDateSolar": "1965-03-01", "fatherId": %d}"""
                .formatted(ong));
        long bo = person("""
                {"fullName": "Nguyễn Văn Hùng", "gender": "MALE", "birthDateSolar": "1970-05-12", "fatherId": %d}"""
                .formatted(ong));
        long hieu = person("{\"fullName\": \"Nguyễn Văn Hiếu\", \"gender\": \"MALE\", \"fatherId\": %d}".formatted(bo));
        long la = person("{\"fullName\": \"Người Lạ\", \"gender\": \"MALE\"}");
        gemini.answer("""
                {"fromCallsTo": "bác", "toCallsFrom": "cháu",
                 "explanation": "Ông Tâm là anh trai của bố Hiếu nên Hiếu gọi là bác (bên nội)."}""");

        api.get(owner, base() + "/persons/" + hieu + "/kinship/" + bac)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.path").value(
                        "Nguyễn Văn Hiếu → bố: Nguyễn Văn Hùng → anh trai (lớn tuổi hơn): Nguyễn Văn Tâm"))
                .andExpect(jsonPath("$.fromCallsTo").value("bác"))
                .andExpect(jsonPath("$.toCallsFrom").value("cháu"));
        assertThat(gemini.lastInstruction()).contains("anh trai (lớn tuổi hơn)");

        api.get(owner, base() + "/persons/" + hieu + "/kinship/" + la)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("KINSHIP_NOT_FOUND"));
    }

    private long person(String body) throws Exception {
        return ((Number) TestApi.read(api.post(owner, base() + "/persons", body).andExpect(status().isCreated()), "$.id"))
                .longValue();
    }

    private String base() {
        return "/api/families/" + familyId;
    }
}
