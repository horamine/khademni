package com.example.userservice.migration;

import com.example.userservice.entity.Freelancer;
import com.example.userservice.repository.FreelancerRepository;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Selection, once: the freelancer accounts that existed before it become "founding" members
 * (number KH-F-0001...), so they keep applying to missions. Accounts created later go through
 * the selection. Applied migrations are recorded in app_migrations.
 */
@Slf4j
@Component
@Order(5)
@RequiredArgsConstructor
public class FoundingMembersMigration implements ApplicationRunner {

    static final String NAME = "selection-founding-members";

    private final JdbcTemplate jdbc;
    private final FreelancerRepository freelancerRepository;
    private final MembershipRepository membershipRepository;

    @Override
    public void run(ApplicationArguments args) {
        int founders = migrate();
        if (founders > 0) {
            log.info("Selection: {} existing freelancers marked as founding members", founders);
        }
    }

    /** Returns how many founders were created (0 when the migration was already applied). */
    @Transactional
    public int migrate() {
        jdbc.execute("create table if not exists app_migrations (name varchar(80) primary key, applied_at timestamp not null)");
        Integer applied = jdbc.queryForObject("select count(*) from app_migrations where name = ?", Integer.class, NAME);
        if (applied != null && applied > 0) {
            return 0;
        }
        int created = 0;
        for (Freelancer freelancer : freelancerRepository.findAll()) {
            if (membershipRepository.existsByUserId(freelancer.getId())) {
                continue;
            }
            Membership m = new Membership();
            m.setUserId(freelancer.getId());
            m.setFounder(true);
            m.setAdmittedOn(freelancer.getCreatedAt() != null ? freelancer.getCreatedAt().toLocalDate() : LocalDate.now());
            m.setMemberNumber("TMP-" + UUID.randomUUID().toString().substring(0, 24));
            m = membershipRepository.saveAndFlush(m);
            m.setMemberNumber(String.format("KH-F-%04d", m.getId()));
            membershipRepository.save(m);
            created++;
        }
        jdbc.update("insert into app_migrations (name, applied_at) values (?, ?)", NAME, LocalDateTime.now());
        return created;
    }
}
