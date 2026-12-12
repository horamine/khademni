package com.example.userservice.selection.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDate;

/** Public membership of a freelancer: number, date, métier and promotion (none for founders). */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record MembershipView(Long userId, String memberNumber, boolean founder, LocalDate admittedOn,
                             DossierView.TradeRef trade, PromotionRef promotion) {

    public record PromotionRef(Long id, String name) {
    }
}
