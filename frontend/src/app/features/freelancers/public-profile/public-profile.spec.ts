import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideToastr } from 'ngx-toastr';
import { PublicProfileComponent } from './public-profile';
import { environment } from '../../../../environments/environment';

const api = environment.apiUrl;
const profile = {
  id: 5, name: 'Yasmine Trabelsi', skills: ['Angular'], experienceYears: 3, availability: 30,
  bio: 'Je crée des interfaces.', city: 'SFAX', jobTitle: 'Développeuse front-end', dailyRate: 300,
  availabilityStatus: 'AVAILABLE', githubUrl: 'https://github.com/yasmine', behanceUrl: null,
  linkedinUrl: null, websiteUrl: null, photoUrl: null, hasCv: true, ratingAverage: 4.5, ratingCount: 2
};

function render(role: 'CLIENT' | 'FREELANCER', userId: number, extra: object = {}) {
  localStorage.setItem('auth', JSON.stringify({ token: 't', userId, email: 'x@x.tn', role, name: 'X' }));
  TestBed.configureTestingModule({
    imports: [PublicProfileComponent],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(), provideToastr(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } }
    ]
  });
  const fixture = TestBed.createComponent(PublicProfileComponent);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  http.expectOne(`${api}/api/freelancers/5`).flush({ ...profile, ...extra });
  http.expectOne(`${api}/api/freelancers/5/realisations`).flush([
    { id: 1, freelancerId: 5, title: 'Boutique en ligne', description: null, link: 'https://shop.tn', imageUrl: null }
  ]);
  http.expectOne(`${api}/api/ratings/freelancer/5`).flush([
    { id: 9, contractId: 3, score: 5, comment: 'Parfait', createdAt: '2026-11-02T10:00:00',
      companyName: 'Sfax Digital', missionTitle: 'Site vitrine' }
  ]);
  fixture.detectChanges();
  return { el: fixture.nativeElement as HTMLElement, http };
}

describe('PublicProfileComponent', () => {
  afterEach(() => localStorage.clear());

  it('shows the profile, realisations and reviews', () => {
    const { el } = render('CLIENT', 8);
    expect(el.querySelector('h1')?.textContent).toContain('Yasmine Trabelsi');
    expect(el.textContent).toContain('Boutique en ligne');
    expect(el.textContent).toContain('Sfax Digital');
    expect(el.textContent).toContain('Site vitrine');
  });

  it('offers the CV to companies', () => {
    const { el } = render('CLIENT', 8);
    expect(el.textContent).toContain('PUBLIC_PROFILE.DOWNLOAD_CV');
  });

  it('does not offer the CV to freelancers', () => {
    const { el } = render('FREELANCER', 7);
    expect(el.textContent).not.toContain('PUBLIC_PROFILE.DOWNLOAD_CV');
  });

  it('opens external links safely', () => {
    const { el } = render('CLIENT', 8);
    const github = Array.from(el.querySelectorAll('a')).find(a => a.href.startsWith('https://github.com'));
    expect(github?.getAttribute('rel')).toContain('noopener');
    expect(github?.getAttribute('target')).toBe('_blank');
  });

  describe('member card', () => {
    const membership = {
      userId: 5, memberNumber: 'KH-2026-0001', founder: false, admittedOn: '2026-12-12',
      trade: { id: 1, code: 'FRONTEND_DEV', nameFr: 'Développeur front-end', nameAr: 'مطوّر واجهات أمامية' },
      promotion: { id: 1, name: 'Djerba' }
    };

    it('shows the card of a member to everyone, with métier, city, promotion and number', () => {
      const { el } = render('CLIENT', 8, { membership });
      const card = el.querySelector('app-member-card');
      expect(card?.textContent).toContain('Yasmine Trabelsi');
      expect(card?.textContent).toContain('Développeur front-end');
      expect(card?.textContent).toContain('CITIES.SFAX');
      expect(card?.textContent).toContain('KH-2026-0001');
      expect(el.querySelector('app-member-card-download')).toBeNull();
    });

    it('lets the member download their card', () => {
      const { el } = render('FREELANCER', 5, { membership });
      expect(el.querySelector('app-member-card-download')).not.toBeNull();
    });

    it('shows no card for a freelancer who is not a member', () => {
      const { el } = render('CLIENT', 8);
      expect(el.querySelector('app-member-card')).toBeNull();
    });
  });
});
