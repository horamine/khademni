package com.example.userservice.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A piece of work shown in a freelancer's portfolio (6 at most), told with its context:
 * the objective, what the freelancer did (description), the result, screenshots and a link.
 */
@Entity
@Table(name = "realisations", indexes = @Index(name = "idx_realisations_freelancer", columnList = "freelancerId"))
@Data
public class Realisation {

    public static final int MAX_PER_FREELANCER = 6;
    /** The main screenshot and two more. */
    public static final int MAX_CAPTURES = 3;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long freelancerId;

    @Column(nullable = false, length = 100)
    private String title;

    /** The objective: what the client or the project needed. */
    @Column(length = 500)
    private String objective;

    /** What the freelancer did. */
    @Column(length = 1000)
    private String description;

    /** The result: what changed, in figures when possible. */
    @Column(length = 500)
    private String result;

    @Column(length = 300)
    private String link;

    /** Generated name of the main screenshot (never the name sent by the browser). */
    @JsonIgnore
    @Column(length = 80)
    private String imageFile;

    /** The other screenshots, in order (generated names). */
    @JsonIgnore
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "realisation_captures", joinColumns = @JoinColumn(name = "realisation_id"))
    @OrderColumn(name = "position")
    @Column(name = "file_name", length = 80)
    private List<String> extraCaptureFiles = new ArrayList<>();

    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
    }

    /** All the screenshots, the main one first. */
    @JsonIgnore
    public List<String> getCaptureFiles() {
        List<String> files = new ArrayList<>();
        if (imageFile != null) files.add(imageFile);
        if (extraCaptureFiles != null) files.addAll(extraCaptureFiles);
        return files;
    }

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public String getImageUrl() {
        return imageFile == null ? null
                : "/api/freelancers/" + freelancerId + "/realisations/" + id + "/image?v=" + imageFile.substring(0, 8);
    }

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public List<String> getCaptureUrls() {
        List<String> files = getCaptureFiles();
        List<String> urls = new ArrayList<>();
        for (int i = 0; i < files.size(); i++) {
            urls.add("/api/freelancers/" + freelancerId + "/realisations/" + id + "/captures/" + i
                    + "?v=" + files.get(i).substring(0, 8));
        }
        return urls;
    }

    /** Objective, what was done, result and at least one screenshot: the work is told in full. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public boolean isContextComplete() {
        return objective != null && description != null && result != null && imageFile != null;
    }
}
