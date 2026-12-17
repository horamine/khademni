import { Contract, ContractStatus } from '../../core/models/application.model';
import {
  etiquetteMission,
  avancement, echeances, initiales, isole, livraisonsSemaine, missionsAffichees, montantProtege, prenom, revenusDuMois
} from './espace';

const now = new Date(2026, 11, 16, 15, 30); // 16 décembre 2026, l'après-midi

function contrat(id: number, status: ContractStatus, startDate: string, endDate: string, payment: number,
  updatedAt?: string): Contract {
  return { id, applicationId: id, freelancerId: 7, clientId: 9, projectId: id, startDate, endDate, status, payment, updatedAt };
}

const boutique = contrat(1, ContractStatus.ACTIVE, '2026-12-06', '2026-12-20', 1800);
const landing = contrat(2, ContractStatus.ACTIVE, '2026-12-10', '2027-01-15', 1450);
const menu = contrat(3, ContractStatus.COMPLETED, '2026-11-20', '2026-12-05', 600, '2026-12-05T18:00:00');
const ancien = contrat(4, ContractStatus.COMPLETED, '2026-10-01', '2026-10-20', 900, '2026-10-21T10:00:00');
const propose = contrat(5, ContractStatus.PENDING, '2026-12-18', '2026-12-30', 700);
const annule = contrat(6, ContractStatus.CANCELLED, '2026-12-01', '2026-12-17', 300);
const tous = [boutique, landing, menu, ancien, propose, annule];

describe('Les calculs des espaces', () => {
  it('measures the route by the time spent between the start and the delivery; a paid mission is at 100', () => {
    expect(avancement(boutique, now)).toBe(71); // 10 jours sur 14
    expect(avancement(menu, now)).toBe(100);
    expect(avancement(propose, now)).toBe(0);
    expect(avancement(annule, now)).toBe(0);
    // Past the delivery date, still in progress: at the island, not beyond
    expect(avancement(contrat(7, ContractStatus.ACTIVE, '2026-12-01', '2026-12-10', 100), now)).toBe(100);
  });

  it('lists the deliveries ahead, the nearest first, and counts those of the week', () => {
    expect(echeances(tous, now).map(e => e.contract.id)).toEqual([1, 2]);
    expect(echeances(tous, now)[0].date).toEqual(new Date(2026, 11, 20));
    expect(livraisonsSemaine(tous, now)).toBe(1);
    // A delivery today still counts
    const aujourdhui = contrat(8, ContractStatus.ACTIVE, '2026-12-01', '2026-12-16', 100);
    expect(echeances([aujourdhui], now).length).toBe(1);
  });

  it('adds the dinars protected on the missions in progress and those paid this month', () => {
    expect(montantProtege(tous)).toBe(3250);
    expect(revenusDuMois(tous, now)).toBe(600);
  });

  it('shows the missions in progress first, then the waiting ones, then the paid ones', () => {
    expect(missionsAffichees(tous).map(c => c.id)).toEqual([2, 1, 5, 4, 3]);
    expect(missionsAffichees(tous, 2).length).toBe(2);
  });

  it('says hello with the first name and draws two initials', () => {
    expect(prenom('Salma Ben Ali')).toBe('Salma');
    expect(initiales('Zitouna Oils')).toBe('ZO');
    expect(initiales(null)).toBe('K');
  });

  it('isolates a name set inside a sentence of the other direction', () => {
    expect(isole('Salma Ben Ali')).toBe('\u2068Salma Ben Ali\u2069');
    expect(isole(null)).toBe('');
  });

  it('tags a recommended mission: close to the profile, urgent, a known client, then new', () => {
    const now = new Date(2026, 11, 16, 15, 0);
    const connus = new Set([9]);
    const sans = { matchScore: 60, deadline: null };
    expect(etiquetteMission({ matchScore: 85, deadline: '2026-12-18' }, { clientId: 9 }, connus, now)).toBe('PROCHE');
    expect(etiquetteMission({ matchScore: 60, deadline: '2026-12-23' }, { clientId: 9 }, connus, now)).toBe('URGENT');
    expect(etiquetteMission({ matchScore: 60, deadline: '2026-12-24' }, { clientId: 9 }, connus, now)).toBe('CLIENT_CONNU');
    // A date already past is not urgent any more
    expect(etiquetteMission({ matchScore: 60, deadline: '2026-12-10' }, undefined, connus, now)).toBeNull();
    expect(etiquetteMission(sans, { clientId: 4, createdAt: '2026-12-14T10:00:00' }, connus, now)).toBe('NOUVELLE');
    expect(etiquetteMission(sans, { clientId: 4, createdAt: '2026-12-01T10:00:00' }, connus, now)).toBeNull();
    expect(etiquetteMission(sans, undefined, connus, now)).toBeNull();
  });
});
