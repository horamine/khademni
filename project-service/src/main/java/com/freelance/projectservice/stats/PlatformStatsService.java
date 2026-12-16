package com.freelance.projectservice.stats;

import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import com.freelance.projectservice.repository.ContractRepository;
import com.freelance.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PlatformStatsService {

    /** Events sent: the dashboard shows the 20 latest of both services together. */
    public static final int EVENTS = 20;

    private final ProjectRepository projectRepository;
    private final ContractRepository contractRepository;
    private final SimpUserRegistry userRegistry;

    @Transactional(readOnly = true)
    public PlatformStats stats(LocalDateTime since) {
        List<PlatformStats.TradeCount> byTrade = projectRepository.countByTradeSince(since).stream()
                .map(row -> new PlatformStats.TradeCount((String) row[0], ((Number) row[1]).longValue()))
                .sorted(Comparator.comparingLong(PlatformStats.TradeCount::count).reversed())
                .toList();
        return new PlatformStats(
                userRegistry.getUserCount(),
                projectRepository.countByStatus(ProjectStatus.OPEN),
                contractRepository.countByStatus(ContractStatus.ACTIVE),
                Math.round(contractRepository.sumPaymentByStatus(ContractStatus.ACTIVE)),
                byTrade,
                events());
    }

    private List<PlatformStats.Event> events() {
        PageRequest latest = PageRequest.of(0, EVENTS);
        List<Project> projects = projectRepository.findAllByOrderByCreatedAtDescIdDesc(latest);
        List<Contract> contracts = contractRepository.findAllByOrderByCreatedAtDescIdDesc(latest);
        Map<Long, Project> projectsOfContracts = projectRepository
                .findAllById(contracts.stream().map(Contract::getProjectId).distinct().toList()).stream()
                .collect(Collectors.toMap(Project::getId, Function.identity()));

        List<PlatformStats.Event> events = new ArrayList<>();
        projects.stream().filter(p -> p.getCreatedAt() != null).forEach(p -> events.add(
                new PlatformStats.Event("PROJECT_PUBLISHED", p.getCreatedAt(), p.getClientId(), p.getId(), p.getTitle())));
        contracts.stream().filter(c -> c.getCreatedAt() != null).forEach(c -> {
            Project project = projectsOfContracts.get(c.getProjectId());
            events.add(new PlatformStats.Event("CONTRACT_PROPOSED", c.getCreatedAt(), c.getClientId(), c.getProjectId(),
                    project == null ? null : project.getTitle()));
        });
        return events.stream()
                .sorted(Comparator.comparing(PlatformStats.Event::at).reversed())
                .limit(EVENTS)
                .toList();
    }
}
