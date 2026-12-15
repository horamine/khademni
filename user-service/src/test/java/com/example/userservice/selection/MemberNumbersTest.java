package com.example.userservice.selection;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.migration.MemberNumbersMigration;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.service.MemberNumbers;
import com.example.userservice.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class MemberNumbersTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private MembershipRepository membershipRepository;
    @Autowired
    private MemberNumbers memberNumbers;
    @Autowired
    private MemberNumbersMigration migration;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private ApplicationContext context;

    @BeforeEach
    void setUp() {
        new SelectionData(context).reset();
    }

    /** A member as numbered before the sequence: number from the row id, no memberSeq. */
    private Membership oldMember(String name, LocalDate admittedOn, String oldNumber) {
        Freelancer f = TestUsers.freelancer(userRepository, name);
        Membership m = new Membership();
        m.setUserId(f.getId());
        m.setFounder(false);
        m.setAdmittedOn(admittedOn);
        m.setMemberNumber(oldNumber);
        return membershipRepository.save(m);
    }

    @Test
    void numbersFollowEachOtherAndAreFormattedWithTheYear() {
        Membership a = new Membership();
        a.setAdmittedOn(LocalDate.of(2026, 12, 3));
        Membership b = new Membership();
        b.setAdmittedOn(LocalDate.of(2027, 1, 9));

        memberNumbers.assign(a);
        memberNumbers.assign(b);

        assertThat(b.getMemberSeq()).isEqualTo(a.getMemberSeq() + 1);
        assertThat(a.getMemberNumber()).isEqualTo(String.format("KH-2026-%04d", a.getMemberSeq()));
        assertThat(b.getMemberNumber()).isEqualTo(String.format("KH-2027-%04d", b.getMemberSeq()));
        assertThat(MemberNumbers.format(2026, 58)).isEqualTo("KH-2026-0058");
    }

    @Test
    void existingMembersAreNumberedInTheOrderOfAdmissionOnce() throws Exception {
        // Created out of order, with old numbers that the new ones will meet
        Membership third = oldMember("Troisième", LocalDate.of(2026, 12, 10), "KH-2026-0001");
        Membership first = oldMember("Première", LocalDate.of(2025, 3, 1), "KH-F-0002");
        Membership second = oldMember("Deuxième", LocalDate.of(2026, 12, 10), "KH-2026-0003");
        jdbc.update("delete from app_migrations where name = 'member-numbers-in-admission-order'");

        assertThat(migration.migrate()).isEqualTo(3);

        Membership m1 = membershipRepository.findById(first.getId()).orElseThrow();
        Membership m2 = membershipRepository.findById(third.getId()).orElseThrow();
        Membership m3 = membershipRepository.findById(second.getId()).orElseThrow();
        // Same day: the one created first comes first
        assertThat(m2.getMemberSeq()).isEqualTo(m1.getMemberSeq() + 1);
        assertThat(m3.getMemberSeq()).isEqualTo(m2.getMemberSeq() + 1);
        assertThat(m1.getMemberNumber()).isEqualTo(MemberNumbers.format(2025, m1.getMemberSeq()));
        assertThat(m3.getMemberNumber()).isEqualTo(MemberNumbers.format(2026, m3.getMemberSeq()));

        // Shown in the profile
        mockMvc.perform(get("/api/selection/members/" + m3.getUserId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.memberNumber").value(m3.getMemberNumber()));

        // Applied once, and a later admission never takes a number already given
        Membership later = oldMember("Plus tard", LocalDate.now(), "KH-T-later");
        assertThat(migration.migrate()).isZero();
        assertThat(membershipRepository.findById(later.getId()).orElseThrow().getMemberSeq()).isNull();
        memberNumbers.assign(later);
        assertThat(later.getMemberSeq()).isGreaterThan(m3.getMemberSeq());
    }
}
