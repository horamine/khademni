package com.freelance.projectservice.repository;

import com.freelance.projectservice.entity.Project;
import com.freelance.projectservice.entity.ProjectStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByClientId(Long clientId);
    List<Project> findByStatus(ProjectStatus status);

    long countByStatus(ProjectStatus status);

    /** Projects published since a time, per métier code: rows [tradeCode, count]. */
    @Query("select p.tradeCode, count(p) from Project p where p.createdAt >= :since group by p.tradeCode")
    List<Object[]> countByTradeSince(@Param("since") LocalDateTime since);

    List<Project> findAllByOrderByCreatedAtDescIdDesc(Pageable pageable);
}