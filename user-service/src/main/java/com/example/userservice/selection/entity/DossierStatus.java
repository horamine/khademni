package com.example.userservice.selection.entity;

/**
 * Life of an admission dossier:
 * BROUILLON -> DEPOSE (by the freelancer) -> EN_EXAMEN (2 examiners assigned) -> ADMIS or PAS_ENCORE (admin).
 */
public enum DossierStatus {
    BROUILLON, DEPOSE, EN_EXAMEN, ADMIS, PAS_ENCORE;

    public boolean isDecided() {
        return this == ADMIS || this == PAS_ENCORE;
    }
}
