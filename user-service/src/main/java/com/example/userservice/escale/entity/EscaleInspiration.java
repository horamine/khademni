package com.example.userservice.escale.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** « Ça m'inspire »: a discreet gesture of a member on the escale of another. Its number is for the author only. */
@Entity
@Table(name = "escale_inspirations",
        uniqueConstraints = @UniqueConstraint(name = "uk_escale_inspiration", columnNames = {"escaleId", "userId"}))
@Data
@NoArgsConstructor
public class EscaleInspiration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long escaleId;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    public EscaleInspiration(Long escaleId, Long userId) {
        this.escaleId = escaleId;
        this.userId = userId;
    }

    @PrePersist
    void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
