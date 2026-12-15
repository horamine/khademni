package com.example.userservice.escale.repository;

import com.example.userservice.escale.entity.EscaleInspiration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

public interface EscaleInspirationRepository extends JpaRepository<EscaleInspiration, Long> {

    boolean existsByEscaleIdAndUserId(Long escaleId, Long userId);

    long countByEscaleId(Long escaleId);

    @Transactional
    void deleteByEscaleIdAndUserId(Long escaleId, Long userId);

    @Transactional
    void deleteByEscaleId(Long escaleId);
}
