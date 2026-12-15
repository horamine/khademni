package com.example.userservice.progress;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserProgressRepository extends JpaRepository<UserProgress, Long> {

    List<UserProgress> findByUserIdOrderByIdAsc(Long userId);

    boolean existsByUserIdAndProgressKey(Long userId, String key);
}
