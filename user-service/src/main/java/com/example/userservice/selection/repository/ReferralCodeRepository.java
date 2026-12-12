package com.example.userservice.selection.repository;

import com.example.userservice.selection.entity.ReferralCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReferralCodeRepository extends JpaRepository<ReferralCode, Long> {

    Optional<ReferralCode> findByCode(String code);

    boolean existsByCode(String code);

    List<ReferralCode> findBySponsorIdOrderByIdAsc(Long sponsorId);

    long countBySponsorId(Long sponsorId);

    Optional<ReferralCode> findByUsedById(Long usedById);

    boolean existsByUsedById(Long usedById);

    /** Uses the code only if nobody did: returns 0 when it was already used (single use, even at the same time). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update ReferralCode r set r.usedById = :userId, r.usedAt = :at where r.id = :id and r.usedById is null")
    int use(@Param("id") Long id, @Param("userId") Long userId, @Param("at") LocalDateTime at);
}
