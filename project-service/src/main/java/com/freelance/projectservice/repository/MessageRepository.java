package com.freelance.projectservice.repository;

import com.freelance.projectservice.entity.Message;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    /** Latest messages, newest first. */
    List<Message> findByConversationIdOrderByIdDesc(Long conversationId, Pageable pageable);

    /** Older messages (before a message id), newest first. */
    List<Message> findByConversationIdAndIdLessThanOrderByIdDesc(Long conversationId, Long beforeId, Pageable pageable);

    /** Messages sent after a message id, oldest first: what a client missed while offline. */
    List<Message> findByConversationIdAndIdGreaterThanOrderByIdAsc(Long conversationId, Long afterId, Pageable pageable);

    @Transactional
    @Modifying(clearAutomatically = true)
    @Query("update Message m set m.readAt = :now where m.conversationId = :conversationId "
            + "and m.senderId <> :readerId and m.readAt is null")
    int markReadBy(@Param("conversationId") Long conversationId, @Param("readerId") Long readerId,
                   @Param("now") LocalDateTime now);

    /** [conversationId, count] of the messages the user has not read, for each conversation. */
    @Query("select m.conversationId, count(m) from Message m where m.conversationId in :ids "
            + "and m.senderId <> :userId and m.readAt is null group by m.conversationId")
    List<Object[]> countUnread(@Param("ids") Collection<Long> conversationIds, @Param("userId") Long userId);
}
