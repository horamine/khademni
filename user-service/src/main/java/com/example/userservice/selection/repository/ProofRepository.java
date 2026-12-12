package com.example.userservice.selection.repository;

import com.example.userservice.selection.entity.Proof;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProofRepository extends JpaRepository<Proof, Long> {

    List<Proof> findByDossierId(Long dossierId);

    Optional<Proof> findByDossierIdAndCriterionId(Long dossierId, Long criterionId);

    boolean existsByCriterionId(Long criterionId);

    void deleteByDossierId(Long dossierId);
}
