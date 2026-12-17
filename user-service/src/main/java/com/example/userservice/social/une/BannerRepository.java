package com.example.userservice.social.une;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BannerRepository extends JpaRepository<Banner, Long> {

    List<Banner> findByActiveTrueOrderByPositionAscIdAsc();

    List<Banner> findAllByOrderByPositionAscIdAsc();

    long countByActiveTrue();
}
