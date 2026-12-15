package com.example.userservice.selection.repository;

import com.example.userservice.selection.entity.Dossier;
import com.example.userservice.selection.entity.DossierStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface DossierRepository extends JpaRepository<Dossier, Long> {

    List<Dossier> findByStatusIn(Collection<DossierStatus> statuses);

    List<Dossier> findByFreelancerIdIn(Collection<Long> freelancerIds);

    List<Dossier> findBySubmittedAtNotNullOrderBySubmittedAtDesc(Pageable pageable);

    List<Dossier> findByStatusAndDecidedAtNotNullOrderByDecidedAtDesc(DossierStatus status, Pageable pageable);

    boolean existsByFreelancerIdAndPromotionId(Long freelancerId, Long promotionId);

    List<Dossier> findByFreelancerIdOrderByCreatedAtDesc(Long freelancerId);

    @Query("select d from Dossier d where (:status is null or d.status = :status) "
            + "and (:promotionId is null or d.promotionId = :promotionId) order by d.submittedAt asc nulls last, d.id asc")
    List<Dossier> search(@Param("status") DossierStatus status, @Param("promotionId") Long promotionId);
}
