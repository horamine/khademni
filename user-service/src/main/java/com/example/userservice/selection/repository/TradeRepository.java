package com.example.userservice.selection.repository;

import com.example.userservice.selection.entity.Trade;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TradeRepository extends JpaRepository<Trade, Long> {

    boolean existsByCode(String code);

    boolean existsByCodeAndIdNot(String code, Long id);

    List<Trade> findAllByOrderByIdAsc();

    List<Trade> findByActiveTrueOrderByIdAsc();
}
