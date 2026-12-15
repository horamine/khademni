package com.example.userservice.selection.repository;

import com.example.userservice.selection.entity.Membership;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MembershipRepository extends JpaRepository<Membership, Long> {

    Optional<Membership> findByUserId(Long userId);

    boolean existsByUserId(Long userId);

    List<Membership> findByUserIdIn(Collection<Long> userIds);

    /** Admitted members of a métier (founders have none). */
    List<Membership> findByTradeIdAndFounderFalse(Long tradeId);

    long countByPromotionIdAndTradeId(Long promotionId, Long tradeId);

    List<Membership> findByPromotionId(Long promotionId);

    /** Members without a number from the sequence, in the order of admission. */
    List<Membership> findByMemberSeqIsNullOrderByAdmittedOnAscIdAsc();
}
