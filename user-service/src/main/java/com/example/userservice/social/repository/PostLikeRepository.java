package com.example.userservice.social.repository;

import com.example.userservice.social.entity.PostLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;

public interface PostLikeRepository extends JpaRepository<PostLike, Long> {

    boolean existsByPostIdAndUserId(Long postId, Long userId);

    List<PostLike> findByUserIdAndPostIdIn(Long userId, Collection<Long> postIds);

    @Transactional
    long deleteByPostIdAndUserId(Long postId, Long userId);

    @Transactional
    long deleteByPostId(Long postId);
}
