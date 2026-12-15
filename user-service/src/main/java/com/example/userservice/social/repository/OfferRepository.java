package com.example.userservice.social.repository;

import com.example.userservice.social.entity.Offer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OfferRepository extends JpaRepository<Offer, Long> {

    List<Offer> findAllByOrderByIdDesc();

    List<Offer> findByFreelancerIdOrderByIdDesc(Long freelancerId);

    long countByFreelancerId(Long freelancerId);
}
