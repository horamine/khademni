package com.freelance.projectservice.stats;

import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;

import static com.freelance.projectservice.security.TestTokens.bearer;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The figures of project-service for the live admin dashboard: role SERVICE only. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class InternalStatsTest {

    private static final String TRADE = "STATS_TRADE";

    @Autowired
    MockMvc mockMvc;
    @Autowired
    ProjectRepository projectRepository;
    @Autowired
    ContractRepository contractRepository;

    private Project project(String title, ProjectStatus status) {
        Project p = new Project();
        p.setTitle(title);
        p.setDescription("Une mission pour vérifier les chiffres du tableau de bord.");
        p.setBudget(4800.0);
        p.setTradeCode(TRADE);
        p.setStatus(status);
        p.setClientId(9100L);
        return projectRepository.save(p);
    }

    @Test
    void givesOpenProjectsContractsInProgressProjectsPerTradeAndLatestEvents() throws Exception {
        Project open = project("Vidéo des oliviers de Sfax", ProjectStatus.OPEN);
        project("Site de la coopérative", ProjectStatus.IN_PROGRESS);
        Contract contract = new Contract();
        contract.setProjectId(open.getId());
        contract.setApplicationId(91000L + open.getId());
        contract.setClientId(9100L);
        contract.setFreelancerId(9200L);
        contract.setStatus(ContractStatus.ACTIVE);
        contract.setPayment(1800.0);
        contractRepository.save(contract);
        long protectedAmount = Math.round(contractRepository.findAll().stream()
                .filter(c -> c.getStatus() == ContractStatus.ACTIVE && c.getPayment() != null)
                .mapToDouble(Contract::getPayment).sum());

        String since = LocalDateTime.now().minusDays(7).withNano(0).toString();
        mockMvc.perform(get("/api/internal/stats").param("since", since)
                        .header(HttpHeaders.AUTHORIZATION, bearer(0, "SERVICE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.connectedNow").value(0))
                .andExpect(jsonPath("$.openProjects").value((int) projectRepository.countByStatus(ProjectStatus.OPEN)))
                .andExpect(jsonPath("$.contractsInProgress").value((int) contractRepository.countByStatus(ContractStatus.ACTIVE)))
                .andExpect(jsonPath("$.protectedAmount").value((int) protectedAmount))
                .andExpect(jsonPath("$.projectsByTrade[?(@.tradeCode == 'STATS_TRADE')].count").value(hasItem(2)))
                .andExpect(jsonPath("$.events[?(@.type == 'CONTRACT_PROPOSED')].title").value(hasItem("Vidéo des oliviers de Sfax")))
                .andExpect(jsonPath("$.events[?(@.type == 'PROJECT_PUBLISHED')].title").value(hasItem("Site de la coopérative")));

        // A period that starts in the future counts no project
        mockMvc.perform(get("/api/internal/stats").param("since", LocalDateTime.now().plusDays(1).withNano(0).toString())
                        .header(HttpHeaders.AUTHORIZATION, bearer(0, "SERVICE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.projectsByTrade").isEmpty());
    }

    @Test
    void onlyTheServicesReadIt() throws Exception {
        String since = LocalDateTime.now().minusDays(7).withNano(0).toString();
        mockMvc.perform(get("/api/internal/stats").param("since", since)
                        .header(HttpHeaders.AUTHORIZATION, bearer(1, "ADMIN")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/internal/stats").param("since", since)
                        .header(HttpHeaders.AUTHORIZATION, bearer(9100, "CLIENT")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/internal/stats").param("since", since))
                .andExpect(status().isForbidden());
    }
}
