package com.example.userservice.social.repository;

import com.example.userservice.social.entity.PostReport;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface PostReportRepository extends JpaRepository<PostReport, Long> {

    List<PostReport> findAllByOrderByCreatedAtDesc(Pageable pageable);

    boolean existsByPostIdAndReporterId(Long postId, Long reporterId);

    @Transactional
    long deleteByPostId(Long postId);
}
