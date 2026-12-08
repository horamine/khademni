package com.example.userservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.util.List;

@Data
public class RegisterRequest {
    @NotBlank(message = "Le nom est obligatoire.")
    @Size(min = 2, max = 100, message = "Le nom doit contenir entre 2 et 100 caractères.")
    private String name;

    @NotBlank(message = "L'email est obligatoire.")
    @Email(message = "L'email n'est pas valide.")
    private String email;

    @NotBlank(message = "Le mot de passe est obligatoire.")
    @Size(min = 6, max = 100, message = "Le mot de passe doit contenir au moins 6 caractères.")
    private String password;

    // Admin accounts cannot be created through public registration
    @NotBlank(message = "Le rôle est obligatoire.")
    @Pattern(regexp = "(?i)FREELANCER|CLIENT", message = "Le rôle doit être FREELANCER ou CLIENT.")
    private String role;

    // champs Freelancer (optionnels)
    private List<String> skills;
    private Integer experienceYears;
    private Integer availability;

    // champs Client (optionnels)
    private String company;
    private String budgetRange;
}