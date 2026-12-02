package com.famora.assistant;

import java.time.LocalDate;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import com.famora.person.FamilyPerson.Gender;

/**
 * The exact way two people in a family tree are connected, found from the tree itself (no guessing): the
 * shortest chain of parent, child, spouse and sibling links. Each step reads "next is &lt;label&gt; of previous",
 * e.g. An → bố: Hùng → anh trai (lớn tuổi hơn): Tâm → con gái: Hoa. Turning that chain into the right Vietnamese
 * form of address (bác, chú, cô, dì, cậu, anh họ...) is left to the assistant, which is given the chain.
 */
public final class KinshipPathFinder {

    private KinshipPathFinder() {
    }

    /** One person as the finder needs them. */
    public record Person(long id, String name, Gender gender, LocalDate birthDate, Long fatherId, Long motherId,
            Long spouseId) {
    }

    /** {@code to} is &lt;label&gt; of {@code from}. */
    public record Step(long from, long to, String label) {
    }

    public static Optional<List<Step>> find(List<Person> people, long fromId, long toId) {
        Map<Long, Person> byId = new HashMap<>();
        people.forEach(p -> byId.put(p.id(), p));
        if (!byId.containsKey(fromId) || !byId.containsKey(toId)) {
            return Optional.empty();
        }
        if (fromId == toId) {
            return Optional.of(List.of());
        }
        Map<Long, Step> cameFrom = new HashMap<>();
        ArrayDeque<Long> queue = new ArrayDeque<>();
        queue.add(fromId);
        cameFrom.put(fromId, null);
        while (!queue.isEmpty()) {
            long current = queue.poll();
            for (Step s : links(byId.get(current), people, byId)) {
                if (cameFrom.containsKey(s.to())) {
                    continue;
                }
                cameFrom.put(s.to(), s);
                if (s.to() == toId) {
                    return Optional.of(path(cameFrom, toId));
                }
                queue.add(s.to());
            }
        }
        return Optional.empty();
    }

    /** "An → bố: Hùng → anh trai (lớn tuổi hơn): Tâm" */
    public static String describe(List<Step> steps, Map<Long, String> names, long fromId) {
        StringBuilder sb = new StringBuilder(names.getOrDefault(fromId, "?"));
        for (Step s : steps) {
            sb.append(" → ").append(s.label()).append(": ").append(names.getOrDefault(s.to(), "?"));
        }
        return sb.toString();
    }

    private static List<Step> path(Map<Long, Step> cameFrom, long toId) {
        List<Step> steps = new ArrayList<>();
        for (Step s = cameFrom.get(toId); s != null; s = cameFrom.get(s.from())) {
            steps.add(s);
        }
        Collections.reverse(steps);
        return steps;
    }

    /** Everyone one link away from {@code p}, labelled from p's side. Siblings first: they make paths shorter. */
    private static List<Step> links(Person p, List<Person> people, Map<Long, Person> byId) {
        List<Step> out = new ArrayList<>();
        for (Person o : people) {
            if (o.id() == p.id()) {
                continue;
            }
            boolean sameFather = p.fatherId() != null && Objects.equals(p.fatherId(), o.fatherId());
            boolean sameMother = p.motherId() != null && Objects.equals(p.motherId(), o.motherId());
            if (sameFather || sameMother) {
                String half = sameFather && !sameMother && o.motherId() != null && p.motherId() != null
                        ? " cùng cha khác mẹ"
                        : sameMother && !sameFather && o.fatherId() != null && p.fatherId() != null ? " cùng mẹ khác cha" : "";
                out.add(new Step(p.id(), o.id(), sibling(p, o) + half));
            }
        }
        if (p.fatherId() != null && byId.containsKey(p.fatherId())) {
            out.add(new Step(p.id(), p.fatherId(), "bố"));
        }
        if (p.motherId() != null && byId.containsKey(p.motherId())) {
            out.add(new Step(p.id(), p.motherId(), "mẹ"));
        }
        for (Person o : people) {
            if (Objects.equals(o.fatherId(), p.id()) || Objects.equals(o.motherId(), p.id())) {
                out.add(new Step(p.id(), o.id(), byGender(o.gender(), "con trai", "con gái", "con")));
            }
        }
        for (Person o : people) {
            boolean married = o.id() != p.id()
                    && (Objects.equals(p.spouseId(), o.id()) || Objects.equals(o.spouseId(), p.id()));
            if (married) {
                out.add(new Step(p.id(), o.id(), byGender(o.gender(), "chồng", "vợ", "vợ hoặc chồng")));
            }
        }
        return out;
    }

    /** What {@code o} is to {@code p}: older or younger brother or sister, when the birth dates say so. */
    private static String sibling(Person p, Person o) {
        if (p.birthDate() == null || o.birthDate() == null || p.birthDate().equals(o.birthDate())) {
            return byGender(o.gender(), "anh hoặc em trai (không rõ ai lớn hơn)",
                    "chị hoặc em gái (không rõ ai lớn hơn)", "anh chị em (không rõ ai lớn hơn)");
        }
        boolean older = o.birthDate().isBefore(p.birthDate());
        return older
                ? byGender(o.gender(), "anh trai (lớn tuổi hơn)", "chị gái (lớn tuổi hơn)", "anh chị (lớn tuổi hơn)")
                : byGender(o.gender(), "em trai (nhỏ tuổi hơn)", "em gái (nhỏ tuổi hơn)", "em (nhỏ tuổi hơn)");
    }

    private static String byGender(Gender g, String male, String female, String unknown) {
        return g == Gender.MALE ? male : g == Gender.FEMALE ? female : unknown;
    }
}
