import { Membership } from '../../core/models/profile.model';
import { Dossier } from '../../core/models/selection.model';

/**
 * « Ta candidature » of the right column: where the admission dossier stands.
 * - MEMBER: admitted (or founder), nothing left to do;
 * - NONE: no dossier yet;
 * - DRAFT: started, not deposited;
 * - DEPOSE / EN_EXAMEN / ADMIS / PAS_ENCORE: the steps of the selection.
 * done: steps lit among the three of the bar (Déposé, En examen, Décision).
 */
export interface Candidacy {
  kind: 'LOADING' | 'MEMBER' | 'NONE' | 'DRAFT' | 'DEPOSE' | 'EN_EXAMEN' | 'ADMIS' | 'PAS_ENCORE';
  done: number;
  dossierId?: number;
}

export function candidacyStep(dossier: Dossier | null | undefined, membership: Membership | null | undefined): Candidacy {
  if (membership) return { kind: 'MEMBER', done: 3 };
  if (dossier === undefined) return { kind: 'LOADING', done: 0 };
  if (dossier === null) return { kind: 'NONE', done: 0 };
  switch (dossier.status) {
    case 'BROUILLON': return { kind: 'DRAFT', done: 0, dossierId: dossier.id };
    case 'DEPOSE': return { kind: 'DEPOSE', done: 1, dossierId: dossier.id };
    case 'EN_EXAMEN': return { kind: 'EN_EXAMEN', done: 2, dossierId: dossier.id };
    case 'ADMIS': return { kind: 'ADMIS', done: 3, dossierId: dossier.id };
    case 'PAS_ENCORE': return { kind: 'PAS_ENCORE', done: 3, dossierId: dossier.id };
  }
}
