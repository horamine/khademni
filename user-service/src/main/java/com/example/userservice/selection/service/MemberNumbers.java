package com.example.userservice.selection.service;

import com.example.userservice.selection.entity.Membership;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Member numbers: one database sequence gives them in the order of admission. A number taken
 * is never given again, even when the admission is cancelled (a sequence never goes back).
 * Shown on the card as « KH 2026 · 0058 »: year of admission, then the number.
 */
@Component
@RequiredArgsConstructor
public class MemberNumbers {

    static final String SEQUENCE = "member_number_seq";

    private final JdbcTemplate jdbc;

    @PostConstruct
    void createSequence() {
        jdbc.execute("create sequence if not exists " + SEQUENCE + " start with 1");
    }

    /** The next number, never used before. */
    public long next() {
        Long value = jdbc.queryForObject("select nextval('" + SEQUENCE + "')", Long.class);
        if (value == null) {
            throw new IllegalStateException("No value from " + SEQUENCE);
        }
        return value;
    }

    /** Gives the membership its number; its date of admission must be set. */
    public void assign(Membership membership) {
        long seq = next();
        membership.setMemberSeq(seq);
        membership.setMemberNumber(format(membership.getAdmittedOn().getYear(), seq));
    }

    /** KH-2026-0058: year of admission and the number. */
    public static String format(int year, long seq) {
        return String.format("KH-%d-%04d", year, seq);
    }
}
