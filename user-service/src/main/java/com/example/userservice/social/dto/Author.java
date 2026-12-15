package com.example.userservice.social.dto;

import com.example.userservice.entity.Governorate;
import com.example.userservice.entity.Role;

import java.time.LocalDate;

/**
 * Who wrote a publication, a comment or an offer, as the feed shows them:
 * the métier (or « Entreprise »), the city, the photo and the date of admission.
 *
 * @param headline    métier of a freelancer, company name of a client
 * @param memberSince date of admission (absent when not a member)
 */
public record Author(Long id, String name, Role role, String headline, Governorate city,
                     String photoUrl, LocalDate memberSince, boolean founder) {
}
