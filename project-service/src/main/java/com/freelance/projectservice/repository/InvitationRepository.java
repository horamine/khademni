package com.freelance.projectservice.repository;

import com.freelance.projectservice.entity.Invitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InvitationRepository extends JpaRepository<Invitation, Long> {

    boolean existsByProjectIdAndFreelancerId(Long projectId, Long freelancerId);

    List<Invitation> findByFreelancerIdOrderByIdDesc(Long freelancerId);

    List<Invitation> findByClientIdAndFreelancerIdOrderByIdDesc(Long clientId, Long freelancerId);

    List<Invitation> findByClientIdOrderByIdDesc(Long clientId);
}
