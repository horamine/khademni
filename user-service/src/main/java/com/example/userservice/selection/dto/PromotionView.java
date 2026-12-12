package com.example.userservice.selection.dto;

import com.example.userservice.selection.entity.Promotion;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

/** A promotion as the API shows it: open or not today, and its places per métier. */
public record PromotionView(Long id, String name, LocalDate opensOn, LocalDate closesOn, boolean open,
                            List<TradePlaces> places) {

    /** Places of one métier; admitted counts the members already admitted on them. */
    public record TradePlaces(Long tradeId, int places, long admitted) {
    }

    public static PromotionView of(Promotion p, LocalDate today, Map<Long, Long> admittedByTrade) {
        List<TradePlaces> places = p.getPlaces().entrySet().stream()
                .sorted(Map.Entry.comparingByKey(Comparator.naturalOrder()))
                .map(e -> new TradePlaces(e.getKey(), e.getValue(), admittedByTrade.getOrDefault(e.getKey(), 0L)))
                .toList();
        return new PromotionView(p.getId(), p.getName(), p.getOpensOn(), p.getClosesOn(), p.isOpenOn(today), places);
    }
}
