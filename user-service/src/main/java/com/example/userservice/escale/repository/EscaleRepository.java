package com.example.userservice.escale.repository;

import com.example.userservice.escale.entity.Escale;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EscaleRepository extends JpaRepository<Escale, Long> {

    /** The feed, newest first. */
    List<Escale> findByHiddenFalseOrderByIdDesc(Pageable page);
}
