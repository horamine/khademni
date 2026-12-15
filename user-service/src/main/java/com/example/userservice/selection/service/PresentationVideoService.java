package com.example.userservice.selection.service;

import com.example.userservice.selection.dto.PresentationVideo;
import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.entity.Dossier;
import com.example.userservice.selection.entity.Proof;
import com.example.userservice.selection.entity.ProofType;
import com.example.userservice.selection.repository.CriterionRepository;
import com.example.userservice.selection.repository.DossierRepository;
import com.example.userservice.selection.repository.ProofRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * The short video a freelancer already made for the dossier is reused on the profile:
 * the first VIDEO proof (in the order of the standard) of the most recent dossier.
 */
@Service
@RequiredArgsConstructor
public class PresentationVideoService {

    private final DossierRepository dossierRepository;
    private final ProofRepository proofRepository;
    private final CriterionRepository criterionRepository;

    public Optional<PresentationVideo> find(Long freelancerId) {
        for (Dossier dossier : dossierRepository.findByFreelancerIdOrderByCreatedAtDesc(freelancerId)) {
            Map<Long, Proof> videos = proofRepository.findByDossierId(dossier.getId()).stream()
                    .filter(p -> p.getType() == ProofType.VIDEO && p.getValue() != null)
                    .collect(Collectors.toMap(Proof::getCriterionId, Function.identity(), (a, b) -> a));
            if (videos.isEmpty()) continue;
            for (Criterion criterion : criterionRepository.findByTradeIdOrderByPositionAscIdAsc(dossier.getTradeId())) {
                Proof proof = videos.get(criterion.getId());
                if (proof != null) {
                    return Optional.of(new PresentationVideo(proof.getValue(), criterion.getTitleFr(), criterion.getTitleAr()));
                }
            }
        }
        return Optional.empty();
    }
}
