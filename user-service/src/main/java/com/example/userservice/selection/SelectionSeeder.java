package com.example.userservice.selection;

import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.TradeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Starting data of the selection, written once on an empty database. */
@Slf4j
@Component
@Order(10)
@RequiredArgsConstructor
public class SelectionSeeder implements ApplicationRunner {

    private final TradeRepository tradeRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (tradeRepository.count() == 0) {
            seedTrades();
        }
    }

    private void seedTrades() {
        trade("FRONTEND_DEV", "Développeur front-end", "مطوّر واجهات أمامية");
        trade("UI_DESIGNER", "Designer UI", "مصمّم واجهات المستخدم");
        trade("WEB_WRITER", "Rédacteur web", "كاتب محتوى للويب");
        trade("VIDEO_EDITOR", "Monteur vidéo", "مونتير فيديو");
        trade("COMMUNITY_MANAGER", "Community manager", "مسيّر مجتمعات رقمية");
        log.info("Selection: 5 métiers created");
    }

    private Trade trade(String code, String nameFr, String nameAr) {
        Trade trade = new Trade();
        trade.setCode(code);
        trade.setNameFr(nameFr);
        trade.setNameAr(nameAr);
        return tradeRepository.save(trade);
    }
}
