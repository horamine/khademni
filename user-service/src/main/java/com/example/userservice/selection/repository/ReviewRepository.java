package com.example.userservice.selection.repository;

import com.example.userservice.selection.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    List<Review> findByDossierIdOrderByIdAsc(Long dossierId);

    Optional<Review> findByDossierIdAndExaminerId(Long dossierId, Long examinerId);

    boolean existsByDossierIdAndExaminerId(Long dossierId, Long examinerId);

    List<Review> findByExaminerIdOrderByAssignedAtDesc(Long examinerId);
}
