import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import fr from '../../../../../public/assets/i18n/fr.json';
import { ClientDashboardComponent } from './dashboard';
import { ApplicationService } from '../../../core/services/application.service';
import { ContractService } from '../../../core/services/contract.service';
import { InvitationService } from '../../../core/services/invitation.service';
import { MessagingService } from '../../../core/services/messaging.service';
import { MatchService } from '../../../core/services/match.service';
import { RecommendedFreelancer } from '../../../core/models/match.model';
import { ProfileService } from '../../../core/services/profile.service';
import { ProgressService } from '../../../core/services/progress.service';
import { ProjectService } from '../../../core/services/project.service';
import { SelectionService } from '../../../core/services/selection.service';
import { Application, ApplicationStatus, Contract, ContractStatus } from '../../../core/models/application.model';
import { Project, ProjectStatus } from '../../../core/models/project.model';

const projets: Project[] = [
  { id: 3, title: 'Vidéo de présentation', description: '', requiredSkills: [], budget: 900, tradeCode: 'VIDEO_EDITOR',
    status: ProjectStatus.OPEN, createdAt: '2026-12-12T10:00:00' },
  { id: 2, title: 'Boutique en ligne bilingue', description: '', requiredSkills: [], budget: 1800, tradeCode: 'FRONTEND_DEV',
    status: ProjectStatus.IN_PROGRESS, createdAt: '2026-12-01T10:00:00' },
  { id: 1, title: 'Photos produits', description: '', requiredSkills: [], budget: 300, status: ProjectStatus.OPEN,
    createdAt: '2026-11-20T10:00:00' }
];

const candidatures: Record<number, Application[]> = {
  3: [
    { id: 1, projectId: 3, freelancerId: 11, freelancerName: 'Karim Jlassi', proposedBudget: 550, matchScore: 92,
      status: ApplicationStatus.PENDING, appliedAt: '2026-12-14T10:00:00' },
    { id: 2, projectId: 3, freelancerId: 12, freelancerName: 'Ines Gharbi', proposedBudget: 650, matchScore: 97,
      status: ApplicationStatus.PENDING, appliedAt: '2026-12-13T10:00:00' },
    { id: 3, projectId: 3, freelancerId: 13, freelancerName: 'Mehdi Jaziri', matchScore: 60,
      status: ApplicationStatus.REJECTED, appliedAt: '2026-12-13T09:00:00' }
  ],
  1: []
};

const contrat: Contract = {
  id: 5, applicationId: 9, freelancerId: 7, clientId: 9, projectId: 2, startDate: '2026-12-06', endDate: '2026-12-20',
  status: ContractStatus.ACTIVE, payment: 1800, projectTitle: 'Boutique en ligne bilingue', freelancerName: 'Salma Ben Ali'
};

const proposes: RecommendedFreelancer[] = [
  { freelancerId: 12, name: 'Ines Gharbi', skills: ['Montage', 'Sous-titres', 'Étalonnage'], dailyRate: 200, matchScore: 91, reasons: [] }
];

async function setup(recommandes: RecommendedFreelancer[] = proposes) {
  localStorage.setItem('auth', JSON.stringify({ token: 't', userId: 9, email: 'zitouna@example.test', role: 'CLIENT', name: 'Zitouna Oils' }));
  TestBed.configureTestingModule({
    imports: [ClientDashboardComponent],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(),
      { provide: ProjectService, useValue: { getMyProjects: () => of(projets) } },
      { provide: ApplicationService, useValue: { getByProject: (id: number) => of(candidatures[id] ?? []) } },
      { provide: ContractService, useValue: { getByClient: () => of([contrat]) } },
      { provide: InvitationService, useValue: { sentByMe: () => of([]) } },
      { provide: ProgressService, useValue: { load: () => of(new Set<string>()) } },
      { provide: SelectionService, useValue: { trades: () => of([
        { id: 1, code: 'VIDEO_EDITOR', nameFr: 'Montage vidéo', nameAr: 'مونتاج', active: true },
        { id: 2, code: 'FRONTEND_DEV', nameFr: 'Développement front-end', nameAr: 'تطوير', active: true }
      ]) } },
      { provide: ProfileService, useValue: { search: () => of({ content: [
        { id: 21, name: 'Yasmine Trabelsi', jobTitle: 'Développeuse front-end', city: 'SFAX', skills: [], dailyRate: 250,
          availabilityStatus: null, ratingAverage: 4.9, ratingCount: 12, photoUrl: null, member: true }
      ], page: 0, size: 3, totalElements: 1, totalPages: 1 }) } },
      { provide: MessagingService, useValue: { unreadTotal: signal(0), list: () => of([]) } },
      { provide: MatchService, useValue: { getRecommendedFreelancers: () => of(recommandes) } }
    ]
  });
  const t = TestBed.inject(TranslateService);
  t.setTranslation('fr', fr);
  t.use('fr');
  const fixture = TestBed.createComponent(ClientDashboardComponent);
  fixture.componentInstance.now.set(new Date(2026, 11, 16, 15, 0));
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const texte = (el: Element | null) => (el?.textContent ?? '').replace(/[\u2068\u2069]/g, '').replace(/\s+/g, ' ').trim();

describe('ClientDashboardComponent: « Ton port »', () => {
  afterEach(() => localStorage.clear());

  it('shows the company and its four key figures from the real data', async () => {
    const el = await setup();
    expect(texte(el.querySelector('h1'))).toBe('Zitouna Oils');
    const tuiles = [...el.querySelectorAll('.kh-chiffres .kh-tuile')];
    expect(tuiles.map(t => texte(t.querySelector('.kh-chiffre')))).toEqual(['2', '3', '1', '1 800 DT']);
    expect(texte(tuiles[1].querySelector('.kh-tuile-sous'))).toBe('2 nouvelle(s)');
    expect(texte(tuiles[2].querySelector('.kh-tuile-sous'))).toBe('livraison le 20 déc.');
    expect(texte(tuiles[3].querySelector('.kh-tuile-sous'))).toBe('versé à la livraison');
  });

  it('lists the missions with their métier, their applications and who does them', async () => {
    const el = await setup();
    const lignes = [...el.querySelectorAll('.kh-tableau tbody tr')].map(l => [...l.querySelectorAll('td')].map(texte));
    expect(lignes[0].slice(0, 3)).toEqual(['Vidéo de présentation Publiée le 12/12/2026', 'Montage vidéo', '3 candidature(s)']);
    // In progress: done with someone, its applications are not read again
    expect(lignes[1].slice(0, 3)).toEqual(['Boutique en ligne bilingue Avec Salma Ben Ali', 'Développement front-end', '—']);
    // Open without a métier nor an application yet
    expect(lignes[2].slice(1, 3)).toEqual(['—', '0 candidature(s)']);
    expect(el.querySelector('.kh-tableau a')!.getAttribute('href')).toBe('/client/projects/3');
  });

  it('puts forward the best candidates of the latest open mission, the refused one aside', async () => {
    const el = await setup();
    const bloc = el.querySelector('kh-bloc.candidats')!;
    expect(texte(bloc.querySelector('h2, .titre, [class*=tete]'))).toContain('Candidats pour « Vidéo de présentation »');
    expect([...bloc.querySelectorAll('.kh-ligne .titre')].map(texte)).toEqual(['Ines Gharbi', 'Karim Jlassi']);
    expect(texte(bloc.querySelector('.kh-ligne'))).toContain('Compatible à 97 %');
  });

  it('tells where the protected money is and to whom it goes', async () => {
    const el = await setup();
    const colonne = el.querySelector('.kh-colonne')!;
    expect(texte(colonne.querySelector('.paiement'))).toBe(
      '1 800 DT sont mis de côté pour « Boutique en ligne bilingue ». Ils seront versés à Salma Ben Ali quand tu valideras la livraison.');
    expect(colonne.querySelector('kh-route')).not.toBeNull();
  });

  it('lays « Talents recommandés » in a carousel for the latest open mission', async () => {
    const el = await setup();
    const carrousel = el.querySelector('kh-carrousel.talents')!;
    expect(texte(carrousel.querySelector('h2'))).toContain('Talents recommandés');
    expect(texte(carrousel.querySelector('.kicker'))).toBe('Pour « Vidéo de présentation »');
    expect(carrousel.querySelector('[khCarrouselAction]')!.getAttribute('href')).toBe('/client/projects/3');
    const cartes = [...carrousel.querySelectorAll('a.talent-carte')];
    expect(cartes.length).toBe(1);
    expect(cartes[0].getAttribute('href')).toBe('/freelancers/12');
    expect(texte(cartes[0].querySelector('.tc-nom'))).toBe('Ines Gharbi');
    expect(texte(cartes[0].querySelector('.tc-sous'))).toBe('Montage · Sous-titres');
    expect(cartes[0].querySelector('app-match-score-badge')).not.toBeNull();
    expect(texte(cartes[0].querySelector('.tc-tarif'))).toBe('À partir de 200 DT');
  });

  it('shows the best rated talents when the matching proposes no one', async () => {
    const el = await setup([]);
    const carrousel = el.querySelector('kh-carrousel.talents')!;
    expect(texte(carrousel.querySelector('.kicker'))).toBe('Les mieux notés');
    const carte = carrousel.querySelector('a.talent-carte')!;
    expect(carte.getAttribute('href')).toBe('/freelancers/21');
    expect(texte(carte.querySelector('.tc-sous'))).toBe('Développeuse front-end · Sfax');
    expect(texte(carte.querySelector('.tc-pied'))).toContain('4,9');
    expect(texte(carte.querySelector('.tc-tarif'))).toBe('À partir de 250 DT');
  });

  it('keeps what the dashboard had: quick actions, the activity chart and the rings', async () => {
    const el = await setup();
    expect(el.querySelector('app-quick-actions')).not.toBeNull();
    expect(el.querySelector('app-activity-chart')).not.toBeNull();
    expect(el.querySelectorAll('app-stat-ring').length).toBe(3);
  });
});
