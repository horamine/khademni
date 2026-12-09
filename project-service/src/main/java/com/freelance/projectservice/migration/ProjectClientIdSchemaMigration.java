package com.freelance.projectservice.migration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.util.List;

/**
 * Schema part of the "projects.client_id: email -> numeric user id" migration.
 *
 * Projects used to store the client's email in projects.client_id (varchar), while
 * contracts and ratings store the numeric user id. Hibernate's ddl-auto=update never
 * changes the type of an existing column, so this runs before Hibernate starts
 * (see {@link MigrationOrderConfig}):
 *
 *   client_id (varchar, email)  ->  legacy_client_email (kept for the data migration)
 *   new client_id (bigint)      ->  filled by {@link ProjectClientIdDataMigration}
 *
 * Does nothing on a fresh database or once the column is already numeric.
 */
@Slf4j
@Component(ProjectClientIdSchemaMigration.BEAN_NAME)
public class ProjectClientIdSchemaMigration {

    static final String BEAN_NAME = "projectClientIdSchemaMigration";

    public ProjectClientIdSchemaMigration(DataSource dataSource) {
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        List<String> types = jdbc.queryForList(
                "SELECT data_type FROM information_schema.columns "
                        + "WHERE table_schema = current_schema() AND table_name = 'projects' AND column_name = 'client_id'",
                String.class);
        if (types.isEmpty() || !"character varying".equalsIgnoreCase(types.get(0))) {
            return;
        }
        log.info("Migrating projects.client_id from email to numeric user id (schema)");
        jdbc.execute("ALTER TABLE projects RENAME COLUMN client_id TO legacy_client_email");
        jdbc.execute("ALTER TABLE projects ADD COLUMN client_id bigint");
    }
}
