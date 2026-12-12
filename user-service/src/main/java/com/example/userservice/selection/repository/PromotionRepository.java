package com.example.userservice.selection.repository;

import com.example.userservice.selection.entity.Promotion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface PromotionRepository extends JpaRepository<Promotion, Long> {

    List<Promotion> findAllByOrderByOpensOnDesc();

    @Query("select p from Promotion p where p.opensOn <= :day and p.closesOn >= :day")
    Optional<Promotion> findOpenOn(@Param("day") LocalDate day);

    /** Another promotion whose period crosses [opensOn, closesOn]. */
    @Query("select count(p) > 0 from Promotion p where p.opensOn <= :closesOn and p.closesOn >= :opensOn "
            + "and (:excludedId is null or p.id <> :excludedId)")
    boolean existsOverlapping(@Param("opensOn") LocalDate opensOn, @Param("closesOn") LocalDate closesOn,
                              @Param("excludedId") Long excludedId);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
