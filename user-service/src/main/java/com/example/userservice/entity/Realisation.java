package com.example.userservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

/** A piece of work shown on a freelancer profile (6 at most). */
@Entity
@Table(name = "realisations", indexes = @Index(name = "idx_realisations_freelancer", columnList = "freelancerId"))
@Data
public class Realisation {

    public static final int MAX_PER_FREELANCER = 6;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long freelancerId;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(length = 1000)
    private String description;

    @Column(length = 300)
    private String link;

    /** Generated name of the stored image (never the name sent by the browser). */
    @JsonIgnore
    @Column(length = 80)
    private String imageFile;

    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
    }

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public String getImageUrl() {
        return imageFile == null ? null
                : "/api/freelancers/" + freelancerId + "/realisations/" + id + "/image?v=" + imageFile.substring(0, 8);
    }
}
