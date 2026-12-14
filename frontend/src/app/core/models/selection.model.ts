/** Selection (task 9): métiers, standards, promotions, dossiers, examination and membership. */

export type ProofType = 'LINK' | 'FILE' | 'VIDEO' | 'TEXT';
export type DossierStatus = 'BROUILLON' | 'DEPOSE' | 'EN_EXAMEN' | 'ADMIS' | 'PAS_ENCORE';
export type Decision = 'ADMIS' | 'PAS_ENCORE';
export type Verdict = 'ATTEINT' | 'PAS_ENCORE';

export const PROOF_TYPES: ProofType[] = ['LINK', 'FILE', 'VIDEO', 'TEXT'];
export const DOSSIER_STATUSES: DossierStatus[] = ['BROUILLON', 'DEPOSE', 'EN_EXAMEN', 'ADMIS', 'PAS_ENCORE'];

/** Longest text proof the API accepts. */
export const MAX_TEXT_PROOF = 4000;

export interface Trade {
  id: number;
  code: string;
  nameFr: string;
  nameAr: string;
  active: boolean;
}

export interface Criterion {
  id: number;
  tradeId: number;
  position: number;
  titleFr: string;
  titleAr: string;
  descriptionFr: string | null;
  descriptionAr: string | null;
  proofType: ProofType;
}

export interface Standard {
  trade: Trade;
  criteria: Criterion[];
}

export interface TradePlaces {
  tradeId: number;
  places: number;
  admitted: number;
}

export interface Promotion {
  id: number;
  name: string;
  opensOn: string;
  closesOn: string;
  open: boolean;
  places: TradePlaces[];
}

export interface Person {
  id: number;
  name: string;
}

export interface TradeRef {
  id: number;
  code: string;
  nameFr: string;
  nameAr: string;
}

export interface ProofView {
  type: ProofType;
  value?: string;
  /** Relative to the API: GET it with the token. */
  fileUrl?: string;
  updatedAt: string;
}

export interface Feedback {
  verdict: Verdict;
  comment?: string;
}

export interface DossierItem {
  criterion: Criterion;
  proof?: ProofView;
  /** Once decided, for the author only: what the examiners said, without their names. */
  feedback?: Feedback[];
}

export interface CriterionOpinion {
  criterionId: number;
  verdict: Verdict;
  comment: string | null;
}

export interface ReviewView {
  examiner: Person;
  assignedAt: string;
  submittedAt?: string;
  recommendation?: Decision;
  comment?: string;
  opinions?: CriterionOpinion[];
}

export interface Dossier {
  id: number;
  status: DossierStatus;
  createdAt: string;
  submittedAt?: string;
  decidedAt?: string;
  decisionComment?: string;
  freelancer: Person;
  sponsored: boolean;
  promotion: { id: number; name: string; opensOn: string; closesOn: string };
  trade: TradeRef;
  complete: boolean;
  items: DossierItem[];
  /** Admin: every review; examiner: their own. */
  reviews?: ReviewView[];
}

export interface ReferralCode {
  code: string;
  used: boolean;
  usedBy?: string;
  usedAt?: string;
}

export interface Sponsorship {
  sponsored: boolean;
  sponsorName?: string;
}

export interface ReviewRequest {
  recommendation: Decision;
  comment: string | null;
  opinions: { criterionId: number; verdict: Verdict; comment: string | null }[];
}

export interface TradeRequest {
  code: string;
  nameFr: string;
  nameAr: string;
  active: boolean;
}

export interface CriterionRequest {
  titleFr: string;
  titleAr: string;
  descriptionFr: string | null;
  descriptionAr: string | null;
  proofType: ProofType;
  position?: number | null;
}

export interface PromotionRequest {
  name: string;
  opensOn: string;
  closesOn: string;
  /** trade id -> number of places */
  places: Record<number, number>;
}

/** A decided dossier. */
export function isDecided(status: DossierStatus): boolean {
  return status === 'ADMIS' || status === 'PAS_ENCORE';
}
