package com.freelance.projectservice.service;

import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.exception.ApiException;
import com.freelance.projectservice.exception.ErrorCode;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ProjectDeadlineTest {

    private ProjectRepository projectRepository;
    private ProjectService service;

    @BeforeEach
    void setUp() {
        projectRepository = mock(ProjectRepository.class);
        service = new ProjectService(projectRepository, mock(ContractRepository.class));
        when(projectRepository.save(any(Project.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private static Project project(LocalDate deadline) {
        Project p = new Project();
        p.setTitle("Site vitrine");
        p.setDescription("Un site vitrine pour une pâtisserie de Sfax.");
        p.setBudget(1500.0);
        p.setDeadline(deadline);
        return p;
    }

    @Test
    void theDeadlineIsSaved() {
        LocalDate in30Days = LocalDate.now().plusDays(30);
        assertThat(service.createProject(project(in30Days), 6L).getDeadline()).isEqualTo(in30Days);
        assertThat(service.createProject(project(null), 6L).getDeadline()).isNull();
    }

    @Test
    void aNewDeadlineCannotBeInThePast() {
        Throwable t = catchThrowable(() -> service.createProject(project(LocalDate.now().minusDays(1)), 6L));
        assertThat(t).isInstanceOf(ApiException.class);
        assertThat(((ApiException) t).getCode()).isEqualTo(ErrorCode.PROJECT_DEADLINE_PAST);
    }

    @Test
    void anOldProjectKeepsItsPassedDeadlineWhenEdited() {
        LocalDate passed = LocalDate.now().minusDays(10);
        Project existing = project(passed);
        existing.setId(4L);
        existing.setClientId(6L);
        when(projectRepository.findById(4L)).thenReturn(Optional.of(existing));

        Project edit = project(passed);
        edit.setTitle("Site vitrine (nouveau titre)");
        assertThat(service.updateProject(4L, edit, 6L, false).getDeadline()).isEqualTo(passed);

        Throwable t = catchThrowable(() -> service.updateProject(4L, project(passed.minusDays(1)), 6L, false));
        assertThat(((ApiException) t).getCode()).isEqualTo(ErrorCode.PROJECT_DEADLINE_PAST);
    }
}
