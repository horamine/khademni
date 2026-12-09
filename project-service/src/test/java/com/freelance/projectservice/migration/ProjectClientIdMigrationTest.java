package com.freelance.projectservice.migration;

import com.freelance.projectservice.service.JwtService;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.reactive.function.client.ClientRequest;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * The "projects.client_id: email -> numeric id" migration, on an in-memory H2 database
 * in PostgreSQL mode. user-service is replaced by a stub WebClient.
 */
class ProjectClientIdMigrationTest {

    private DriverManagerDataSource dataSource;
    private JdbcTemplate jdbc;
    private final List<ClientRequest> requests = new ArrayList<>();

    @BeforeEach
    void setUp() {
        dataSource = new DriverManagerDataSource();
        dataSource.setUrl("jdbc:h2:mem:" + UUID.randomUUID()
                + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1");
        jdbc = new JdbcTemplate(dataSource);
    }

    /** The old schema: client_id holds the client's email. */
    private void createLegacyProjects() {
        jdbc.execute("CREATE TABLE projects (id bigint PRIMARY KEY, title varchar(255), client_id varchar(255))");
        jdbc.update("INSERT INTO projects VALUES (1, 'Site vitrine', 'yasmine@khademni.test')");
        jdbc.update("INSERT INTO projects VALUES (2, 'Application mobile', 'Yasmine@Khademni.test')");
        jdbc.update("INSERT INTO projects VALUES (3, 'Logo', 'parti@khademni.test')");
    }

    private String columnType(String column) {
        List<String> types = jdbc.queryForList(
                "SELECT data_type FROM information_schema.columns WHERE table_schema = current_schema() "
                        + "AND table_name = 'projects' AND column_name = ?", String.class, column);
        return types.isEmpty() ? null : types.get(0).toLowerCase();
    }

    private ProjectClientIdDataMigration dataMigration(String responseJson) {
        JwtService jwtService = mock(JwtService.class);
        when(jwtService.generateServiceToken()).thenReturn("service-token");
        WebClient.Builder builder = WebClient.builder().exchangeFunction(request -> {
            requests.add(request);
            return Mono.just(ClientResponse.create(HttpStatus.OK)
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .body(responseJson)
                    .build());
        });
        return new ProjectClientIdDataMigration(dataSource, jwtService, builder, "http://user-service:8081");
    }

    @Test
    void schemaMigrationRenamesTheEmailColumnAndAddsANumericOne() {
        createLegacyProjects();

        new ProjectClientIdSchemaMigration(dataSource);

        assertThat(columnType("legacy_client_email")).isEqualTo("character varying");
        assertThat(columnType("client_id")).isEqualTo("bigint");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM projects WHERE client_id IS NULL", Integer.class))
                .isEqualTo(3);
    }

    @Test
    void schemaMigrationDoesNothingOnAFreshOrAlreadyMigratedDatabase() {
        new ProjectClientIdSchemaMigration(dataSource);
        assertThat(columnType("client_id")).isNull();

        jdbc.execute("CREATE TABLE projects (id bigint PRIMARY KEY, client_id bigint)");
        new ProjectClientIdSchemaMigration(dataSource);
        assertThat(columnType("client_id")).isEqualTo("bigint");
        assertThat(columnType("legacy_client_email")).isNull();
    }

    @Test
    void dataMigrationLinksProjectsToTheIdsReturnedByUserService() {
        createLegacyProjects();
        new ProjectClientIdSchemaMigration(dataSource);

        // user-service answers with lower-cased emails; parti@ has no account any more
        dataMigration("{\"yasmine@khademni.test\": 6}").migrate();

        Map<Long, Long> clientIds = new java.util.HashMap<>();
        jdbc.query("SELECT id, client_id FROM projects", rs -> {
            clientIds.put(rs.getLong("id"), (Long) rs.getObject("client_id"));
        });
        assertThat(clientIds).containsEntry(1L, 6L).containsEntry(2L, 6L).containsEntry(3L, null);

        assertThat(requests).hasSize(1);
        assertThat(requests.get(0).url().getPath()).isEqualTo("/api/users/ids-by-email");
        assertThat(requests.get(0).headers().getFirst(HttpHeaders.AUTHORIZATION)).isEqualTo("Bearer service-token");
    }

    @Test
    void dataMigrationCallsNobodyWhenThereIsNothingToMigrate() {
        jdbc.execute("CREATE TABLE projects (id bigint PRIMARY KEY, client_id bigint)");
        dataMigration("{}").migrate();
        assertThat(requests).isEmpty();
    }
}
