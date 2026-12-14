package com.freelance.projectservice.migration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;

/**
 * Hibernate creates notifications.type with a CHECK listing the values of NotificationType
 * at the time the table was created, and ddl-auto=update never changes it: on a database
 * created before the ADMISSION_* or INVITATION_* types, those notifications were refused
 * (and only logged). The enum is checked by JPA, so the outdated CHECK is dropped.
 * Runs before Hibernate (see {@link MigrationOrderConfig}); does nothing on a fresh database.
 */
@Slf4j
@Component(NotificationTypeCheckMigration.BEAN_NAME)
public class NotificationTypeCheckMigration {

    static final String BEAN_NAME = "notificationTypeCheckMigration";
    static final String CONSTRAINT = "notifications_type_check";

    public NotificationTypeCheckMigration(DataSource dataSource) {
        run(new JdbcTemplate(dataSource));
    }

    static void run(JdbcTemplate jdbc) {
        Integer found = jdbc.queryForObject(
                "SELECT count(*) FROM information_schema.table_constraints "
                        + "WHERE table_schema = current_schema() AND table_name = 'notifications' AND constraint_name = ?",
                Integer.class, CONSTRAINT);
        if (found == null || found == 0) {
            return;
        }
        log.info("Dropping the outdated check on notifications.type");
        jdbc.execute("ALTER TABLE notifications DROP CONSTRAINT " + CONSTRAINT);
    }
}
