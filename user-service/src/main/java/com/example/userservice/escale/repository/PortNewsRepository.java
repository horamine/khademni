package com.example.userservice.escale.repository;

import com.example.userservice.escale.entity.PortNews;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface PortNewsRepository extends JpaRepository<PortNews, Long> {

    List<PortNews> findAllByOrderByCreatedAtDescIdDesc();

    /** The news between two escales of the feed: after {@code from} (excluded), up to {@code to} (included). */
    List<PortNews> findByCreatedAtGreaterThanAndCreatedAtLessThanEqualOrderByCreatedAtDesc(LocalDateTime from, LocalDateTime to);
}
