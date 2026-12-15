package com.example.userservice.selection.repository;

import com.example.userservice.selection.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    /** Examinations not sent back, assigned before a time. */
    List<Review> findBySubmittedAtIsNullAndAssignedAtBefore(LocalDateTime before);

    List<Review> findByDossierIdOrderByIdAsc(Long dossierId);

    Optional<Review> findByDossierIdAndExaminerId(Long dossierId, Long examinerId);

    boolean existsByDossierIdAndExaminerId(Long dossierId, Long examinerId);

    List<Review> findByExaminerIdOrderByAssignedAtDesc(Long examinerId);
}
