package com.example.userservice.social.dto;

import com.example.userservice.selection.dto.DossierView;

import java.time.LocalDateTime;

/**
 * A card of « Offres des membres ».
 *
 * @param level    FOUNDER, CONFIRMED (5 reviews or more, 4.5 on average) or MEMBER
 * @param imageUrl the first capture of the member's realisations, when there is one
 * @param saved    kept by the reader (the heart); false for a visitor
 */
public record OfferView(Long id, String title, Integer priceFrom, DossierView.TradeRef trade,
                        Author freelancer, String level, Double ratingAverage, int ratingCount,
                        String imageUrl, LocalDateTime createdAt, boolean mine, boolean saved) {
}
