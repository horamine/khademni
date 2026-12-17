package com.freelance.projectservice.repository;

import com.freelance.projectservice.entity.Contract;
import com.freelance.projectservice.entity.ContractStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ContractRepository extends JpaRepository<Contract, Long> {
    List<Contract> findByFreelancerId(Long freelancerId);
    List<Contract> findByClientId(Long clientId);
    List<Contract> findByProjectId(Long projectId);
    Optional<Contract> findByApplicationId(Long applicationId);

    long countByStatus(ContractStatus status);

    /** Dinars of the contracts in a status (0 when there is none). */
    @Query("select coalesce(sum(c.payment), 0) from Contract c where c.status = :status")
    double sumPaymentByStatus(@Param("status") ContractStatus status);

    List<Contract> findAllByOrderByCreatedAtDescIdDesc(Pageable pageable);
}
