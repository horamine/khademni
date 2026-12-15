package com.example.userservice.social.repository;

import com.example.userservice.social.entity.Follow;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface FollowRepository extends JpaRepository<Follow, Long> {

    boolean existsByFollowerIdAndFollowedId(Long followerId, Long followedId);

    @Query("select f.followedId from Follow f where f.followerId = :followerId")
    List<Long> followedBy(@Param("followerId") Long followerId);

    @Transactional
    long deleteByFollowerIdAndFollowedId(Long followerId, Long followedId);
}
