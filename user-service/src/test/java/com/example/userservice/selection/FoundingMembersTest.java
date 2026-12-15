package com.example.userservice.selection;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.migration.FoundingMembersMigration;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class FoundingMembersTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private MembershipRepository membershipRepository;
    @Autowired
    private FoundingMembersMigration migration;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private ApplicationContext context;

    @BeforeEach
    void setUp() {
        new SelectionData(context).reset();
    }

    @Test
    void existingFreelancersBecomeFoundingMembersOnce() throws Exception {
        Freelancer existing = TestUsers.freelancer(userRepository, "Ancienne");
        TestUsers.client(userRepository, "Entreprise", "Sfax Digital");
        jdbc.update("delete from app_migrations");

        assertThat(migration.migrate()).isPositive();

        Membership m = membershipRepository.findByUserId(existing.getId()).orElseThrow();
        assertThat(m.isFounder()).isTrue();
        assertThat(m.getMemberSeq()).isNotNull();
        assertThat(m.getMemberNumber()).matches("KH-\\d{4}-\\d{4,}");
        assertThat(m.getTradeId()).isNull();
        mockMvc.perform(get("/api/selection/members/" + existing.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.founder").value(true))
                .andExpect(jsonPath("$.memberNumber").value(m.getMemberNumber()));

        // Applied once: an account created afterwards goes through the selection
        Freelancer newcomer = TestUsers.freelancer(userRepository, "Nouvelle");
        assertThat(migration.migrate()).isZero();
        assertThat(membershipRepository.existsByUserId(newcomer.getId())).isFalse();
        mockMvc.perform(get("/api/selection/members/" + newcomer.getId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("MEMBERSHIP_NOT_FOUND"));
    }
}
