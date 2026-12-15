package com.freelance.projectservice.repository;

import com.freelance.projectservice.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    Optional<Conversation> findByApplicationId(Long applicationId);

    Optional<Conversation> findByDirectKey(String directKey);

    /** Conversations of a user, the most recent exchange first. */
    @Query("select c from Conversation c where c.clientId = :userId or c.freelancerId = :userId "
            + "order by coalesce(c.lastMessageAt, c.createdAt) desc, c.id desc")
    List<Conversation> findAllOfUser(@Param("userId") Long userId);

    @Query("select c from Conversation c order by coalesce(c.lastMessageAt, c.createdAt) desc, c.id desc")
    List<Conversation> findAllRecentFirst();
}
