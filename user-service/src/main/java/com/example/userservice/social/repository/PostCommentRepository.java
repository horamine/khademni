package com.example.userservice.social.repository;

import com.example.userservice.social.entity.PostComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;

public interface PostCommentRepository extends JpaRepository<PostComment, Long> {

    List<PostComment> findByPostIdOrderByIdAsc(Long postId);

    List<PostComment> findByPostIdInOrderByIdAsc(Collection<Long> postIds);

    @Transactional
    long deleteByPostId(Long postId);
}
