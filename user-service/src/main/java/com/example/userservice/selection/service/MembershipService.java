package com.example.userservice.selection.service;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.selection.dto.DossierView;
import com.example.userservice.selection.dto.MembershipView;
import com.example.userservice.selection.entity.Membership;
import com.example.userservice.selection.repository.MembershipRepository;
import com.example.userservice.selection.repository.PromotionRepository;
import com.example.userservice.selection.repository.TradeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Optional;

/** Reading memberships: who is a member, with which number, métier and promotion. */
@Service
@RequiredArgsConstructor
public class MembershipService {

    private final MembershipRepository membershipRepository;
    private final TradeRepository tradeRepository;
    private final PromotionRepository promotionRepository;

    public Optional<MembershipView> find(Long userId) {
        return membershipRepository.findByUserId(userId).map(this::view);
    }

    public MembershipView get(Long userId) {
        return find(userId).orElseThrow(() -> new ApiException(ErrorCode.MEMBERSHIP_NOT_FOUND));
    }

    private MembershipView view(Membership m) {
        DossierView.TradeRef trade = m.getTradeId() == null ? null : tradeRepository.findById(m.getTradeId())
                .map(t -> new DossierView.TradeRef(t.getId(), t.getCode(), t.getNameFr(), t.getNameAr()))
                .orElse(null);
        MembershipView.PromotionRef promotion = m.getPromotionId() == null ? null
                : promotionRepository.findById(m.getPromotionId())
                .map(p -> new MembershipView.PromotionRef(p.getId(), p.getName()))
                .orElse(null);
        return new MembershipView(m.getUserId(), m.getMemberNumber(), m.isFounder(), m.getAdmittedOn(), trade, promotion);
    }
}
