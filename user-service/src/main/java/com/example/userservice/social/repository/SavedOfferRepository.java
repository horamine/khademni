package com.example.userservice.social.repository;

import com.example.userservice.social.entity.SavedOffer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;

public interface SavedOfferRepository extends JpaRepository<SavedOffer, Long> {

    boolean existsByOfferIdAndUserId(Long offerId, Long userId);

    List<SavedOffer> findByUserIdAndOfferIdIn(Long userId, Collection<Long> offerIds);

    /** The offers kept by someone, the last kept first. */
    List<SavedOffer> findByUserIdOrderByIdDesc(Long userId);

    @Transactional
    long deleteByOfferIdAndUserId(Long offerId, Long userId);

    @Transactional
    long deleteByOfferId(Long offerId);
}
