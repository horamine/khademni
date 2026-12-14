import { Criterion, Dossier, DossierItem, ProofType } from '../../../core/models/selection.model';

/** Test data shared by the selection specs. */
export function criterion(id: number, proofType: ProofType, position = id): Criterion {
  return {
    id, tradeId: 1, position, proofType,
    titleFr: `Critère ${id}`, titleAr: `معيار ${id}`,
    descriptionFr: `Description ${id}`, descriptionAr: `وصف ${id}`
  };
}

export function item(c: Criterion, value?: string): DossierItem {
  return value === undefined ? { criterion: c } : {
    criterion: c,
    proof: c.proofType === 'FILE'
      ? { type: 'FILE', fileUrl: `/api/selection/dossiers/3/proofs/${c.id}/file`, updatedAt: '2026-12-12T10:00:00' }
      : { type: c.proofType, value, updatedAt: '2026-12-12T10:00:00' }
  };
}

/** A draft of the front-end métier: link, file, video, text; `proofs` fills the first ones. */
export function draft(proofs = 0, overrides: Partial<Dossier> = {}): Dossier {
  const criteria = [criterion(11, 'LINK'), criterion(12, 'FILE'), criterion(13, 'VIDEO'), criterion(14, 'TEXT')];
  const values = ['https://yasmine.tn', 'file', 'https://youtu.be/abc', 'Mon choix technique'];
  return {
    id: 3,
    status: 'BROUILLON',
    createdAt: '2026-12-12T09:00:00',
    freelancer: { id: 7, name: 'Yasmine Trabelsi' },
    sponsored: false,
    promotion: { id: 1, name: 'Djerba', opensOn: '2026-12-01', closesOn: '2027-02-10' },
    trade: { id: 1, code: 'FRONTEND_DEV', nameFr: 'Développeur front-end', nameAr: 'مطوّر واجهات أمامية' },
    complete: proofs >= criteria.length,
    items: criteria.map((c, i) => item(c, i < proofs ? values[i] : undefined)),
    ...overrides
  };
}
