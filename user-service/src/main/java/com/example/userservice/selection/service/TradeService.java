package com.example.userservice.selection.service;

import com.example.userservice.exception.ApiException;
import com.example.userservice.exception.ErrorCode;
import com.example.userservice.selection.dto.TradeRequest;
import com.example.userservice.selection.entity.Trade;
import com.example.userservice.selection.repository.TradeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TradeService {

    private final TradeRepository tradeRepository;

    /** Public list: active métiers only; the admin also sees the inactive ones. */
    public List<Trade> list(boolean includeInactive) {
        return includeInactive ? tradeRepository.findAllByOrderByIdAsc() : tradeRepository.findByActiveTrueOrderByIdAsc();
    }

    public Trade get(Long id) {
        return tradeRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.TRADE_NOT_FOUND));
    }

    @Transactional
    public Trade create(TradeRequest request) {
        if (tradeRepository.existsByCode(request.code())) {
            throw new ApiException(ErrorCode.TRADE_CODE_USED);
        }
        Trade trade = new Trade();
        apply(trade, request);
        return tradeRepository.save(trade);
    }

    @Transactional
    public Trade update(Long id, TradeRequest request) {
        Trade trade = get(id);
        if (tradeRepository.existsByCodeAndIdNot(request.code(), id)) {
            throw new ApiException(ErrorCode.TRADE_CODE_USED);
        }
        apply(trade, request);
        return tradeRepository.save(trade);
    }

    private static void apply(Trade trade, TradeRequest request) {
        trade.setCode(request.code());
        trade.setNameFr(request.nameFr().trim());
        trade.setNameAr(request.nameAr().trim());
        if (request.active() != null) {
            trade.setActive(request.active());
        }
    }
}
