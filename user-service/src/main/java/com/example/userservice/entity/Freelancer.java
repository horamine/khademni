package com.example.userservice.entity;

import com.example.userservice.selection.dto.MembershipView;
import com.example.userservice.selection.dto.PresentationVideo;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import java.util.List;

@Entity
@Table(name = "freelancers")
@Data
@EqualsAndHashCode(callSuper = true)
@PrimaryKeyJoinColumn(name = "id")
public class Freelancer extends User {

    @ElementCollection
    @CollectionTable(
            name = "freelancer_skills",
            joinColumns = @JoinColumn(name = "freelancer_id")
    )
    @Column(name = "skill")
    private List<String> skills;

    private int experienceYears;
    /** Hours per week, used by the match score. */
    private int availability;
    private boolean profileComplete;

    // Rich profile (task 6)
    @Column(length = 1000)
    private String bio;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Governorate city;

    /** Métier, e.g. "Développeuse web". */
    @Column(length = 100)
    private String jobTitle;

    /** Daily rate in dinars, no decimals. */
    private Integer dailyRate;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private AvailabilityStatus availabilityStatus;

    @Column(length = 300)
    private String githubUrl;
    @Column(length = 300)
    private String behanceUrl;
    @Column(length = 300)
    private String linkedinUrl;
    @Column(length = 300)
    private String websiteUrl;

    /** Generated names of the stored files (never the name sent by the browser). */
    @JsonIgnore
    @Column(length = 80)
    private String photoFile;
    @JsonIgnore
    @Column(length = 80)
    private String cvFile;

    /** Copy of the ratings kept by project-service, so the list can filter and sort on it. */
    private Double ratingAverage;
    private Integer ratingCount;

    /**
     * Membership of Khademni (number, métier, promotion), filled when the profile is read;
     * absent when the freelancer is not a member. Not stored here.
     */
    @Transient
    @JsonInclude(JsonInclude.Include.NON_NULL)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private MembershipView membership;

    /** The video of the admission dossier, shown again on the profile. Not stored here. */
    @Transient
    @JsonInclude(JsonInclude.Include.NON_NULL)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private PresentationVideo presentationVideo;

    /** Relative URL of the photo; the file name changes at each upload, so caches stay correct. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public String getPhotoUrl() {
        return photoFile == null ? null : "/api/freelancers/" + getId() + "/photo?v=" + photoFile.substring(0, 8);
    }

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public boolean isHasCv() {
        return cvFile != null;
    }
}
