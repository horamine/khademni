package com.example.userservice.escale.repository;

import com.example.userservice.escale.entity.Escale;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EscaleRepository extends JpaRepository<Escale, Long> {

    /** The feed of the readers, newest first, without the hidden escales nor the one « à la une ». */
    List<Escale> findByHiddenFalseAndFeaturedFalseOrderByIdDesc(Pageable page);

    /** The feed of the admin: the hidden escales stay, to be shown again. */
    List<Escale> findByFeaturedFalseOrderByIdDesc(Pageable page);

    Optional<Escale> findFirstByFeaturedTrueAndHiddenFalse();

    List<Escale> findByFeaturedTrue();
}
