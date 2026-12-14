package com.freelance.projectservice.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "projects")
@Data
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Le titre est obligatoire.")
    @Size(min = 5, max = 150, message = "Le titre doit contenir entre 5 et 150 caractères.")
    @Column(length = 150)
    private String title;
    @NotBlank(message = "La description est obligatoire.")
    @Size(min = 20, max = 5000, message = "La description doit contenir entre 20 et 5000 caractères.")
    @Column(length = 5000)
    private String description;

    @ElementCollection
    @CollectionTable(name = "project_required_skills",
            joinColumns = @JoinColumn(name = "project_id"))
    @Column(name = "skill")
    private List<String> requiredSkills;

    @NotNull(message = "Le budget est obligatoire.")
    @Positive(message = "Le budget doit être positif.")
    private Double budget;

    /** Date limite de la mission (optionnelle), au format AAAA-MM-JJ. */
    private LocalDate deadline;

    /**
     * Métier of the project (code of a selection trade, e.g. FRONTEND_DEV), optional: it orders
     * "Parcourir les projets" for the members of that métier and counts in the compatibility score.
     */
    @Pattern(regexp = "^[A-Z][A-Z0-9_]{1,39}$", message = "Le métier n'est pas valide.")
    @Column(length = 40)
    private String tradeCode;

    @Enumerated(EnumType.STRING)
    private ProjectStatus status;

    /** Id of the client in user-service (same numeric id as in contracts and ratings). */
    private Long clientId;

    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
        if (status == null) status = ProjectStatus.OPEN;
    }
}