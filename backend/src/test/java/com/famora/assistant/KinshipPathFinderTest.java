package com.famora.assistant;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.famora.assistant.KinshipPathFinder.Person;
import com.famora.assistant.KinshipPathFinder.Step;
import com.famora.person.FamilyPerson.Gender;

class KinshipPathFinderTest {

    // Ông(1) ♥ Bà(2) -> Bác Tâm(3, 1965) and Bố Hùng(4, 1970); Bố ♥ Mẹ Lan(5); Bố & Mẹ -> Hiếu(6);
    // Bác Tâm -> Hoa(7); Mẹ Lan's own father Ông ngoại(8). Người lạ(9) has no link.
    static final List<Person> TREE = List.of(
            new Person(1, "Ông", Gender.MALE, null, null, null, 2L),
            new Person(2, "Bà", Gender.FEMALE, null, null, null, 1L),
            new Person(3, "Tâm", Gender.MALE, LocalDate.of(1965, 1, 1), 1L, 2L, null),
            new Person(4, "Hùng", Gender.MALE, LocalDate.of(1970, 1, 1), 1L, 2L, 5L),
            new Person(5, "Lan", Gender.FEMALE, null, 8L, null, 4L),
            new Person(6, "Hiếu", Gender.MALE, LocalDate.of(1998, 1, 1), 4L, 5L, null),
            new Person(7, "Hoa", Gender.FEMALE, LocalDate.of(1995, 1, 1), 3L, null, null),
            new Person(8, "Ông ngoại", Gender.MALE, null, null, null, null),
            new Person(9, "Người lạ", Gender.MALE, null, null, null, null));

    static final Map<Long, String> NAMES = Map.of(1L, "Ông", 2L, "Bà", 3L, "Tâm", 4L, "Hùng", 5L, "Lan", 6L, "Hiếu",
            7L, "Hoa", 8L, "Ông ngoại", 9L, "Người lạ");

    @Test
    @DisplayName("Cháu tới bác: qua bố, rồi anh trai lớn tuổi hơn của bố (nên là bác, không phải chú)")
    void nephewToOlderUncle() {
        List<Step> steps = KinshipPathFinder.find(TREE, 6, 3).orElseThrow();
        assertThat(KinshipPathFinder.describe(steps, NAMES, 6))
                .isEqualTo("Hiếu → bố: Hùng → anh trai (lớn tuổi hơn): Tâm");
    }

    @Test
    @DisplayName("Anh chị em họ: qua bố, bác, rồi con gái của bác")
    void cousins() {
        assertThat(KinshipPathFinder.describe(KinshipPathFinder.find(TREE, 6, 7).orElseThrow(), NAMES, 6))
                .isEqualTo("Hiếu → bố: Hùng → anh trai (lớn tuổi hơn): Tâm → con gái: Hoa");
    }

    @Test
    @DisplayName("Bên ngoại đi qua mẹ; con dâu nối qua vợ chồng")
    void maternalSideAndInLaws() {
        assertThat(KinshipPathFinder.describe(KinshipPathFinder.find(TREE, 6, 8).orElseThrow(), NAMES, 6))
                .isEqualTo("Hiếu → mẹ: Lan → bố: Ông ngoại");
        assertThat(KinshipPathFinder.describe(KinshipPathFinder.find(TREE, 1, 5).orElseThrow(), NAMES, 1))
                .isEqualTo("Ông → con trai: Hùng → vợ: Lan");
    }

    @Test
    @DisplayName("Không rõ ngày sinh: ghi rõ là không biết ai lớn hơn; không nối được thì không có đường")
    void unknownAgeAndNoPath() {
        List<Person> twins = List.of(
                new Person(1, "Bố", Gender.MALE, null, null, null, null),
                new Person(2, "An", Gender.FEMALE, null, 1L, null, null),
                new Person(3, "Bình", Gender.MALE, null, 1L, null, null));
        assertThat(KinshipPathFinder.find(twins, 2, 3).orElseThrow().get(0).label())
                .isEqualTo("anh hoặc em trai (không rõ ai lớn hơn)");
        assertThat(KinshipPathFinder.find(TREE, 6, 9)).isEmpty();
        assertThat(KinshipPathFinder.find(TREE, 6, 6).orElseThrow()).isEmpty();
    }
}
