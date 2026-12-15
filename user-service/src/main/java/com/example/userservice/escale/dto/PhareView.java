package com.example.userservice.escale.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Where the reader is in the journey, for « le mot du phare »:
 * RIVAGE (portfolio in progress), PHARE (dossier under examination), ILE (member),
 * ENTREPRISE (a company). Null for an admin. The sentence itself is chosen by the frontend.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PhareView(PhareStage stage) {

    public enum PhareStage { RIVAGE, PHARE, ILE, ENTREPRISE }
}
