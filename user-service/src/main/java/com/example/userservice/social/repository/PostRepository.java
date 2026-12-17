package com.example.userservice.social.repository;

import com.example.userservice.social.entity.Post;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface PostRepository extends JpaRepository<Post, Long> {

    /** The feed, newest first; before: id of the last publication already shown (null for the first page). */
    @Query("select p from Post p where (:before is null or p.id < :before) order by p.id desc")
    List<Post> page(@Param("before") Long before, Pageable pageable);

    /** The same page, limited to some authors (the « Abonnements » tab: the people the reader follows). */
    @Query("select p from Post p where p.authorId in :authors and (:before is null or p.id < :before) order by p.id desc")
    List<Post> pageOf(@Param("authors") Collection<Long> authors, @Param("before") Long before, Pageable pageable);
}
