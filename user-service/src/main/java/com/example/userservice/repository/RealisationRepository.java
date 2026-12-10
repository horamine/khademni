package com.example.userservice.repository;

import com.example.userservice.entity.Realisation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RealisationRepository extends JpaRepository<Realisation, Long> {
    List<Realisation> findByFreelancerIdOrderByCreatedAtAsc(Long freelancerId);
    long countByFreelancerId(Long freelancerId);
    Optional<Realisation> findByIdAndFreelancerId(Long id, Long freelancerId);
}
