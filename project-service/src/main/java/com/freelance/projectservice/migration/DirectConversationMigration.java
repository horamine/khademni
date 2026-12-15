package com.freelance.projectservice.migration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.util.List;

/**
 * Direct conversations (« Contacter » an offer, « Envoyer un message » from the feed) belong to
 * no project nor application: conversations.project_id and application_id become optional.
 * Hibernate's ddl-auto=update never drops a NOT NULL, so this runs before Hibernate
 * (see {@link MigrationOrderConfig}); does nothing on a fresh database or once done.
 */
@Slf4j
@Component(DirectConversationMigration.BEAN_NAME)
public class DirectConversationMigration {

    static final String BEAN_NAME = "directConversationMigration";

    public DirectConversationMigration(DataSource dataSource) {
        run(new JdbcTemplate(dataSource));
    }

    static void run(JdbcTemplate jdbc) {
        for (String column : List.of("project_id", "application_id")) {
            List<String> nullable = jdbc.queryForList(
                    "SELECT is_nullable FROM information_schema.columns "
                            + "WHERE table_schema = current_schema() AND table_name = 'conversations' AND column_name = ?",
                    String.class, column);
            if (!nullable.isEmpty() && "NO".equalsIgnoreCase(nullable.get(0))) {
                log.info("Making conversations.{} optional (direct conversations)", column);
                jdbc.execute("ALTER TABLE conversations ALTER COLUMN " + column + " DROP NOT NULL");
            }
        }
    }
}
