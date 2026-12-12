package com.example.userservice.selection.service;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.selection.dto.PromotionRequest;
import com.example.userservice.selection.dto.PromotionView;
import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.PromotionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Promotions: one open at a time, guaranteed by periods that never overlap. */
@Service
@RequiredArgsConstructor
public class PromotionService {

    private final PromotionRepository promotionRepository;
    private final TradeService tradeService;
    private final MembershipRepository membershipRepository;
    private final Clock clock;

    public LocalDate today() {
        return LocalDate.now(clock);
    }

    public List<PromotionView> list() {
        return promotionRepository.findAllByOrderByOpensOnDesc().stream().map(this::view).toList();
    }

    public Promotion get(Long id) {
        return promotionRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.PROMOTION_NOT_FOUND));
    }

    /** The promotion open today, or NO_OPEN_PROMOTION. */
    public Promotion current() {
        return promotionRepository.findOpenOn(today()).orElseThrow(() -> new ApiException(ErrorCode.NO_OPEN_PROMOTION));
    }

    public PromotionView view(Promotion promotion) {
        return PromotionView.of(promotion, today(), admittedByTrade(promotion));
    }

    /** Members admitted in this promotion, per métier. */
    private Map<Long, Long> admittedByTrade(Promotion promotion) {
        return membershipRepository.findByPromotionId(promotion.getId()).stream()
                .collect(Collectors.groupingBy(Membership::getTradeId, Collectors.counting()));
    }

    @Transactional
    public Promotion create(PromotionRequest request) {
        check(request, null);
        Promotion promotion = new Promotion();
        apply(promotion, request);
        return promotionRepository.save(promotion);
    }

    @Transactional
    public Promotion update(Long id, PromotionRequest request) {
        Promotion promotion = get(id);
        check(request, id);
        apply(promotion, request);
        return promotionRepository.save(promotion);
    }

    private void check(PromotionRequest request, Long id) {
        if (request.closesOn().isBefore(request.opensOn())) {
            throw new ApiException(ErrorCode.PROMOTION_DATES_INVALID);
        }
        String name = request.name().trim();
        if (id == null ? promotionRepository.existsByNameIgnoreCase(name)
                : promotionRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ApiException(ErrorCode.PROMOTION_NAME_USED);
        }
        if (promotionRepository.existsOverlapping(request.opensOn(), request.closesOn(), id)) {
            throw new ApiException(ErrorCode.PROMOTION_PERIOD_OVERLAP);
        }
        request.places().forEach((tradeId, places) -> {
            tradeService.get(tradeId);
            if (places == null || places < 1) {
                throw new ApiException(ErrorCode.PROMOTION_PLACES_INVALID);
            }
        });
    }

    private static void apply(Promotion promotion, PromotionRequest request) {
        promotion.setName(request.name().trim());
        promotion.setOpensOn(request.opensOn());
        promotion.setClosesOn(request.closesOn());
        promotion.setPlaces(new HashMap<>(request.places()));
    }
}
