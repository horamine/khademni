package com.example.userservice.selection;

import com.example.userservice.selection.entity.Promotion;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.PromotionRepository;
import com.example.userservice.selection.repository.TradeRepository;
import org.springframework.context.ApplicationContext;

import java.time.LocalDate;
import java.util.Map;

/** Test data of the selection; reset() empties what the tests create (métiers and standard stay). */
final class SelectionData {

    private final ApplicationContext context;

    SelectionData(ApplicationContext context) {
        this.context = context;
    }

    private <T> T bean(Class<T> type) {
        return context.getBean(type);
    }

    void reset() {
        bean(PromotionRepository.class).deleteAll();
    }

    Trade trade(String code) {
        return bean(TradeRepository.class).findAll().stream()
                .filter(t -> t.getCode().equals(code)).findFirst().orElseThrow();
    }

    Promotion promotion(String name, LocalDate opensOn, LocalDate closesOn, Map<Long, Integer> places) {
        Promotion p = new Promotion();
        p.setName(name);
        p.setOpensOn(opensOn);
        p.setClosesOn(closesOn);
        p.getPlaces().putAll(places);
        return bean(PromotionRepository.class).save(p);
    }

    /** A promotion open today. */
    Promotion openPromotion(String name, Map<Long, Integer> places) {
        LocalDate today = LocalDate.now();
        return promotion(name, today.minusDays(5), today.plusDays(30), places);
    }
}
