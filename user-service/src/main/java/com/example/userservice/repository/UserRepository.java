package com.example.userservice.repository;

import com.example.userservice.entity.Role;
import com.example.userservice.entity.User;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    List<User> findByCreatedAtGreaterThanEqual(LocalDateTime since);

    List<User> findByRoleInOrderByCreatedAtDesc(Collection<Role> roles, Pageable pageable);

    Optional<User> findByEmail(String email);
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmail(String email);

    /** Records the last use of Khademni (see ActivityTracker). */
    @Transactional
    @Modifying
    // Native: on the joined tables of User, Hibernate would write a CTE that H2 refuses
    @Query(value = "update users set last_active_at = :at where lower(email) = :email", nativeQuery = true)
    int markActive(@Param("email") String email, @Param("at") LocalDateTime at);

    /** People who used Khademni since a moment (the stories), the most recent first. */
    List<User> findByLastActiveAtGreaterThanEqualAndRoleInOrderByLastActiveAtDesc(LocalDateTime since,
                                                                                 Collection<Role> roles,
                                                                                 Pageable pageable);
}