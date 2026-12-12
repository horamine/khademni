package com.example.userservice.selection.repository;

import com.example.userservice.selection.entity.Criterion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CriterionRepository extends JpaRepository<Criterion, Long> {

    List<Criterion> findByTradeIdOrderByPositionAscIdAsc(Long tradeId);

    long countByTradeId(Long tradeId);
}
