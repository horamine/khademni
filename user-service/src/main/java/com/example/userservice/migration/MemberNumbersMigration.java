package com.example.userservice.migration;

import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.service.MemberNumbers;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Member numbers, once: the members admitted before the number sequence (founders included)
 * are numbered in the order of their admission (date, then order of creation), from 0001.
 * Runs after {@link FoundingMembersMigration}. Applied migrations are recorded in app_migrations.
 */
@Slf4j
@Component
@Order(6)
@RequiredArgsConstructor
public class MemberNumbersMigration implements ApplicationRunner {

    static final String NAME = "member-numbers-in-admission-order";

    private final JdbcTemplate jdbc;
    private final MembershipRepository membershipRepository;
    private final MemberNumbers memberNumbers;

    @Override
    public void run(ApplicationArguments args) {
        int numbered = migrate();
        if (numbered > 0) {
            log.info("Member numbers: {} members numbered in the order of admission", numbered);
        }
    }

    /** Returns how many members were numbered (0 when the migration was already applied). */
    @Transactional
    public int migrate() {
        jdbc.execute("create table if not exists app_migrations (name varchar(80) primary key, applied_at timestamp not null)");
        Integer applied = jdbc.queryForObject("select count(*) from app_migrations where name = ?", Integer.class, NAME);
        if (applied != null && applied > 0) {
            return 0;
        }
        List<Membership> members = membershipRepository.findByMemberSeqIsNullOrderByAdmittedOnAscIdAsc();
        // Old numbers first set aside: a new number may be the old one of another member
        members.forEach(m -> m.setMemberNumber("TMP-" + UUID.randomUUID().toString().substring(0, 24)));
        membershipRepository.saveAllAndFlush(members);
        members.forEach(memberNumbers::assign);
        membershipRepository.saveAllAndFlush(members);
        jdbc.update("insert into app_migrations (name, applied_at) values (?, ?)", NAME, LocalDateTime.now());
        return members.size();
    }
}
