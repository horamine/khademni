import { Contract, ContractStatus } from '../../core/models/application.model';

/**
 * What the spaces compute from the real contracts: no figure is invented. Pure functions,
 * the date of « now » passed in, so the tests do not depend on the day they run.
 */

const JOUR = 24 * 60 * 60 * 1000;

/** A date of the API (« 2026-12-20 » or « 2026-12-20T10:00:00 ») read as a local day, at midnight. */
export function jourLocal(value: string | null | undefined): Date | null {
  if (!value) return null;
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function minuit(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * How far a mission went, from 0 to 100: a paid (completed) mission is at 100, a mission in progress
 * at the share of the time already spent between its start and its delivery, the others at 0.
 */
export function avancement(c: Contract, now = new Date()): number {
  if (c.status === ContractStatus.COMPLETED) return 100;
  if (c.status !== ContractStatus.ACTIVE) return 0;
  const debut = jourLocal(c.startDate);
  const fin = jourLocal(c.endDate);
  if (!debut || !fin) return 0;
  const total = fin.getTime() - debut.getTime();
  if (total <= 0) return minuit(now) >= fin ? 100 : 0;
  const fait = (minuit(now).getTime() - debut.getTime()) / total;
  return Math.max(0, Math.min(100, Math.round(fait * 100)));
}

export interface Echeance {
  contract: Contract;
  date: Date;
}

/** The deliveries still ahead (today included) of the missions in progress, the nearest first. */
export function echeances(contracts: Contract[], now = new Date(), max = 3): Echeance[] {
  const aujourdhui = minuit(now).getTime();
  return contracts
    .filter(c => c.status === ContractStatus.ACTIVE)
    .map(c => ({ contract: c, date: jourLocal(c.endDate) }))
    .filter((e): e is Echeance => !!e.date && e.date.getTime() >= aujourdhui)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, max);
}

/** Deliveries within the next seven days (« 1 livraison cette semaine »). */
export function livraisonsSemaine(contracts: Contract[], now = new Date()): number {
  const limite = minuit(now).getTime() + 7 * JOUR;
  return echeances(contracts, now, Infinity).filter(e => e.date.getTime() < limite).length;
}

/** Dinars set aside on the missions in progress: paid at delivery. */
export function montantProtege(contracts: Contract[]): number {
  return contracts.filter(c => c.status === ContractStatus.ACTIVE).reduce((s, c) => s + (c.payment ?? 0), 0);
}

/** Dinars of the missions completed (paid) during the month of « now ». */
export function revenusDuMois(contracts: Contract[], now = new Date()): number {
  return contracts
    .filter(c => c.status === ContractStatus.COMPLETED)
    .filter(c => {
      const d = jourLocal(c.updatedAt ?? c.endDate);
      return !!d && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
    .reduce((s, c) => s + (c.payment ?? 0), 0);
}

/** The missions shown in the table: in progress first, then waiting, then paid; the latest first. */
export function missionsAffichees(contracts: Contract[], max = 5): Contract[] {
  const rang: Partial<Record<ContractStatus, number>> = {
    [ContractStatus.ACTIVE]: 0, [ContractStatus.PENDING]: 1, [ContractStatus.COMPLETED]: 2
  };
  return contracts
    .filter(c => c.status !== undefined && c.status in rang)
    .sort((a, b) => (rang[a.status!]! - rang[b.status!]!) || ((b.id ?? 0) - (a.id ?? 0)))
    .slice(0, max);
}

/** The tag of a card of « Missions pour toi », the first that holds (docs/design/khademni-identite-freelance.html). */
export type EtiquetteMission = 'PROCHE' | 'URGENT' | 'CLIENT_CONNU' | 'NOUVELLE';

/** From this match score, a mission is « très proche de ton profil ». */
export const SCORE_PROCHE = 80;

/**
 * Close to the profile (score of 80 or more), urgent (due within 7 days), a known client (one the
 * freelancer already had a contract with) or new (published within 3 days); none otherwise.
 */
export function etiquetteMission(
  mission: { matchScore: number; deadline: string | null },
  projet: { clientId?: number; createdAt?: string } | undefined,
  clientsConnus: ReadonlySet<number>,
  now = new Date()
): EtiquetteMission | null {
  if (mission.matchScore >= SCORE_PROCHE) return 'PROCHE';
  const echeance = jourLocal(mission.deadline);
  if (echeance) {
    const aujourdhui = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const jours = Math.round((echeance.getTime() - aujourdhui.getTime()) / JOUR);
    if (jours >= 0 && jours <= 7) return 'URGENT';
  }
  if (projet?.clientId && clientsConnus.has(projet.clientId)) return 'CLIENT_CONNU';
  const publie = projet?.createdAt ? new Date(projet.createdAt) : null;
  if (publie && !isNaN(publie.getTime()) && now.getTime() - publie.getTime() <= 3 * JOUR) return 'NOUVELLE';
  return null;
}

/**
 * A name or a title set inside a translated sentence, isolated (U+2068 … U+2069) so that a French
 * name does not scramble the order of an Arabic sentence, nor the reverse.
 */
export function isole(text: string | null | undefined): string {
  return text ? `\u2068${text}\u2069` : '';
}

/** First name only (« Bonjour Salma »). */
export function prenom(name: string | null | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}

/** Two initials for the round avatars (« Zitouna Oils » → « ZO »). */
export function initiales(name: string | null | undefined): string {
  return (name ?? '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'K';
}
