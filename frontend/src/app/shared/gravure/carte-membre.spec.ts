import { TestBed } from '@angular/core/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import fr from '../../../../public/assets/i18n/fr.json';
import { Membership } from '../../core/models/profile.model';
import { CarteEtat, CarteMembreComponent, carteNumero } from './carte-membre';

const salma: Membership = {
  userId: 7, memberNumber: 'KH-2026-0058', founder: false, admittedOn: '2026-12-04',
  trade: { id: 1, code: 'FRONTEND_DEV', nameFr: 'Développement front-end', nameAr: 'تطوير الواجهات' },
  promotion: { id: 2, name: 'Djerba' }
};

function render(etat: CarteEtat, membership: Membership | null = null, nom = '') {
  TestBed.configureTestingModule({ providers: [provideTranslateService()] });
  const t = TestBed.inject(TranslateService);
  t.setTranslation('fr', fr);
  t.use('fr');
  const fixture = TestBed.createComponent(CarteMembreComponent);
  fixture.componentRef.setInput('etat', etat);
  fixture.componentRef.setInput('membership', membership);
  fixture.componentRef.setInput('nom', nom);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('carteNumero', () => {
  it('prints the member number as on a bank card', () => {
    expect(carteNumero('KH-2026-0058')).toBe('KH 2026 · 0058');
    expect(carteNumero('KH-2027-12345')).toBe('KH 2027 · 12345');
    expect(carteNumero('KH-T-abc')).toBe('KH T abc');
  });
});

describe('CarteMembreComponent', () => {
  afterEach(() => localStorage.clear());

  it('opens the card of a member: number, name, métier, promotion and date of admission', () => {
    const el = render('membre', salma, 'Salma Ben Ali');
    const text = el.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('KH 2026 · 0058');
    expect(text).toContain('Salma Ben Ali');
    expect(text).toContain('Développement front-end');
    expect(text).toContain('Promotion Djerba');
    expect(text).toMatch(/Membre depuis\s*déc\.? 2026/);
    expect(getComputedStyle(el.querySelector('.nom')!).textTransform).toBe('uppercase');

    const card = el.querySelector('[role="img"]')!;
    expect(card.getAttribute('aria-label')).toContain('Salma Ben Ali');
    expect(card.getAttribute('aria-label')).toContain('KH 2026 · 0058');
    expect(el.querySelector('.face')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('greys the card of a candidate: no number yet, « Ta carte t\'attend »', () => {
    const el = render('candidat', null, 'Salma Ben Ali');
    expect(el.querySelector('.carte')!.classList).toContain('candidat');
    expect(el.textContent).toContain("Ta carte t'attend");
    expect(el.textContent).not.toMatch(/KH \d{4}/);
  });

  it('shows a visitor an empty card to open', () => {
    const el = render('visiteur');
    expect(el.textContent).toContain('Ouvre ta carte Khademni');
    expect(el.querySelector('.nom')).toBeNull();
    expect(el.querySelector('[role="img"]')!.getAttribute('aria-label')).toContain('rejoins Khademni');
  });
});
