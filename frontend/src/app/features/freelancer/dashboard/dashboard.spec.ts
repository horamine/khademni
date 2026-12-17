import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import fr from '../../../../../public/assets/i18n/fr.json';
import { FreelancerDashboardComponent } from './dashboard';
import { ApplicationService } from '../../../core/services/application.service';
import { ContractService } from '../../../core/services/contract.service';
import { MatchService } from '../../../core/services/match.service';
import { MessagingService } from '../../../core/services/messaging.service';
import { ProfileService } from '../../../core/services/profile.service';
import { RatingService } from '../../../core/services/rating.service';
import { SelectionService } from '../../../core/services/selection.service';
import { Application, ApplicationStatus, Contract, ContractStatus } from '../../../core/models/application.model';
import { Conversation } from '../../../core/models/messaging.model';

function contrat(id: number, status: ContractStatus, startDate: string, endDate: string, payment: number,
  projectTitle: string, updatedAt?: string): Contract {
  return { id, applicationId: id, freelancerId: 7, clientId: 9, projectId: id, startDate, endDate, status, payment,
    projectTitle, clientName: 'Zitouna Oils', updatedAt };
}

const contrats = [
  contrat(1, ContractStatus.ACTIVE, '2026-12-06', '2026-12-20', 1800, 'Boutique en ligne'),
  contrat(2, ContractStatus.ACTIVE, '2026-12-10', '2027-01-15', 1450, 'Page de lancement'),
  contrat(3, ContractStatus.COMPLETED, '2026-11-20', '2026-12-05', 600, 'Menu du restaurant', '2026-12-05T18:00:00')
];

const candidatures = [
  { id: 1, projectId: 4, freelancerId: 7, status: ApplicationStatus.PENDING, appliedAt: '2026-12-14T10:00:00', projectTitle: 'Logo' },
  { id: 2, projectId: 5, freelancerId: 7, status: ApplicationStatus.ACCEPTED, appliedAt: '2026-12-01T10:00:00', projectTitle: 'Site' }
] as Application[];

const conversation: Conversation = {
  id: 11, clientId: 9, clientName: 'Zitouna Oils', freelancerId: 7, freelancerName: 'Salma Ben Ali',
  lastMessageAt: '2026-12-16T09:00:00', lastMessagePreview: 'Les photos sont prêtes.', unreadCount: 1
};

async function setup() {
  localStorage.setItem('auth', JSON.stringify({ token: 't', userId: 7, email: 'salma@example.test', role: 'FREELANCER', name: 'Salma Ben Ali' }));
  TestBed.configureTestingModule({
    imports: [FreelancerDashboardComponent],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(),
      { provide: ApplicationService, useValue: { getByFreelancer: () => of(candidatures) } },
      { provide: ContractService, useValue: { getByFreelancer: () => of(contrats) } },
      { provide: MatchService, useValue: { getRecommendedProjects: () => of([]) } },
      { provide: ProfileService, useValue: { completion: () => of({ percent: 80, missing: ['CV', 'LINKS'], threshold: 80, publicProfile: true }) } },
      { provide: RatingService, useValue: { getAverage: () => of({ freelancerId: 7, averageScore: 4.9, totalRatings: 12 }) } },
      { provide: SelectionService, useValue: { myDossiers: () => of([]), loadMyMembership: () => of(null), myMembership: signal(null) } },
      { provide: MessagingService, useValue: { unreadTotal: signal(1), list: () => of([conversation]) } }
    ]
  });
  const t = TestBed.inject(TranslateService);
  t.setTranslation('fr', fr);
  t.use('fr');
  const fixture = TestBed.createComponent(FreelancerDashboardComponent);
  fixture.componentInstance.now.set(new Date(2026, 11, 16, 15, 0));
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const texte = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('FreelancerDashboardComponent: « Ta route »', () => {
  afterEach(() => localStorage.clear());

  it('greets by the first name and shows the four key figures from the real data', async () => {
    const el = await setup();
    expect(texte(el.querySelector('h1'))).toBe('Bonjour Salma');
    const tuiles = [...el.querySelectorAll('.kh-chiffres .kh-tuile')];
    expect(tuiles.length).toBe(4);
    expect(tuiles.map(t => texte(t.querySelector('.kh-chiffre')))).toEqual(['2', '2', '600 DT', '4,9']);
    expect(texte(tuiles[0].querySelector('.kh-tuile-sous'))).toBe('1 livraison(s) cette semaine');
    expect(texte(tuiles[1].querySelector('.kh-tuile-sous'))).toBe('1 en attente de réponse');
    expect(texte(tuiles[2].querySelector('.kh-tuile-sous'))).toBe('dont 3 250 DT protégés');
    expect(texte(tuiles[3].querySelector('.kh-tuile-sous'))).toBe('sur 12 avis');
  });

  it('writes the next stop from the nearest delivery', async () => {
    const el = await setup();
    expect(texte(el.querySelector('kh-note.escale'))).toContain('prochaine escale : le 20 décembre');
  });

  it('draws each mission on its route: in progress by the time spent, paid at the island', async () => {
    const el = await setup();
    const lignes = [...el.querySelectorAll('.kh-tableau tbody tr')];
    expect(lignes.map(l => texte(l.querySelector('td > div')))).toEqual([
      'Page de lancement', 'Boutique en ligne', 'Menu du restaurant'
    ]);
    expect(lignes.length).toBe(3);
    expect(lignes.every(l => l.querySelector('kh-route'))).toBe(true);
    expect(texte(lignes[2].querySelector('.kh-etiquette.ok'))).toBe('Payée');
    expect(texte(lignes[1])).toContain('Livraison le 20/12/2026');
  });

  it('fills the column: deadlines, card, profile and the latest messages', async () => {
    const el = await setup();
    const colonne = el.querySelector('.kh-colonne')!;
    expect(colonne.querySelectorAll('.kh-date').length).toBe(2);
    expect(colonne.querySelector('kh-carte-membre')).not.toBeNull();
    expect([...colonne.querySelectorAll('.manques li')].map(texte)).toEqual(['ton CV', 'un lien']);
    const message = colonne.querySelector('a.message')!;
    expect(message.getAttribute('href')).toBe('/messages/11');
    expect(texte(message)).toContain('ZO');
    expect(texte(message)).toContain('Zitouna Oils');
    expect(texte(message)).toContain('Nouveau');
  });

  it('keeps what the dashboard had: quick actions, the activity chart and the rings', async () => {
    const el = await setup();
    expect(el.querySelector('app-quick-actions')).not.toBeNull();
    expect(el.querySelector('app-activity-chart')).not.toBeNull();
    expect(el.querySelectorAll('app-stat-ring').length).toBe(3);
  });
});
