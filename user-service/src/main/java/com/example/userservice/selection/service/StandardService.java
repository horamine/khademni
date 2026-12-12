package com.example.userservice.selection.service;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.selection.dto.CriterionRequest;
import com.example.userservice.selection.dto.StandardView;
import com.example.userservice.selection.entity.Criterion;
import com.example.userservice.selection.repository.CriterionRepository;
import com.example.userservice.selection.repository.ProofRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** The standard of each métier: its list of criteria. */
@Service
@RequiredArgsConstructor
public class StandardService {

    private final TradeService tradeService;
    private final CriterionRepository criterionRepository;
    private final ProofRepository proofRepository;

    public StandardView standard(Long tradeId) {
        return new StandardView(tradeService.get(tradeId), criteria(tradeId));
    }

    public List<Criterion> criteria(Long tradeId) {
        return criterionRepository.findByTradeIdOrderByPositionAscIdAsc(tradeId);
    }

    public Criterion get(Long tradeId, Long criterionId) {
        return criterionRepository.findById(criterionId)
                .filter(c -> c.getTradeId().equals(tradeId))
                .orElseThrow(() -> new ApiException(ErrorCode.CRITERION_NOT_FOUND));
    }

    @Transactional
    public Criterion add(Long tradeId, CriterionRequest request) {
        tradeService.get(tradeId);
        Criterion criterion = new Criterion();
        criterion.setTradeId(tradeId);
        apply(criterion, request);
        if (request.position() == null) {
            criterion.setPosition((int) criterionRepository.countByTradeId(tradeId) + 1);
        }
        return criterionRepository.save(criterion);
    }

    @Transactional
    public Criterion update(Long tradeId, Long criterionId, CriterionRequest request) {
        Criterion criterion = get(tradeId, criterionId);
        apply(criterion, request);
        return criterionRepository.save(criterion);
    }

    /** Refused once a dossier holds a proof for it (CRITERION_IN_USE): change it instead. */
    @Transactional
    public void delete(Long tradeId, Long criterionId) {
        Criterion criterion = get(tradeId, criterionId);
        if (proofRepository.existsByCriterionId(criterionId)) {
            throw new ApiException(ErrorCode.CRITERION_IN_USE);
        }
        criterionRepository.delete(criterion);
    }

    private static void apply(Criterion criterion, CriterionRequest request) {
        criterion.setTitleFr(request.titleFr().trim());
        criterion.setTitleAr(request.titleAr().trim());
        criterion.setDescriptionFr(blankToNull(request.descriptionFr()));
        criterion.setDescriptionAr(blankToNull(request.descriptionAr()));
        criterion.setProofType(request.proofType());
        if (request.position() != null) {
            criterion.setPosition(request.position());
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
