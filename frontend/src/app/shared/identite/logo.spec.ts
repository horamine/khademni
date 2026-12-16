import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { ThemeService } from '../../core/services/theme.service';
import { LogoComponent } from './logo';

@Component({
  standalone: true,
  imports: [LogoComponent],
  template: `<kh-logo [clair]="clair()" [hauteur]="hauteur()" [lien]="lien()" [selonTheme]="selonTheme()" />`
})
class LogoHost {
  readonly clair = signal(false);
  readonly hauteur = signal(24);
  readonly lien = signal<string | null>('/accueil');
  readonly selonTheme = signal(false);
}

describe('<kh-logo>', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService(), provideRouter([])] });
    const t = TestBed.inject(TranslateService);
    t.setTranslation('fr', { KH: { LOGO: { ALT: 'Khademni' } } });
    t.setTranslation('ar', { KH: { LOGO: { ALT: 'خدمني' } } });
    t.use('fr');
    TestBed.inject(ThemeService).theme.set('light');
  });

  const rendre = () => {
    const fixture = TestBed.createComponent(LogoHost);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  };

  it('shows the ink logo file, translated alt, at the asked height, linked to the platform home', () => {
    const { el } = rendre();
    const a = el.querySelector('kh-logo a')!;
    expect(a.getAttribute('href')).toBe('/accueil');
    const img = a.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('brand/khademni-logo.svg');
    expect(img.getAttribute('alt')).toBe('Khademni');
    expect(img.style.height).toBe('var(--kh-logo-taille, 24px)');
    // Le texte n'est jamais redessiné : pas de mot ni de point en HTML
    expect(el.querySelector('kh-logo')!.textContent!.trim()).toBe('');
  });

  it('uses the cream file on dark grounds, and without link when asked', () => {
    const { fixture, el } = rendre();
    fixture.componentInstance.clair.set(true);
    fixture.componentInstance.lien.set(null);
    fixture.componentInstance.hauteur.set(40);
    fixture.detectChanges();
    expect(el.querySelector('kh-logo a')).toBeNull();
    const img = el.querySelector('kh-logo img') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('brand/khademni-logo-clair.svg');
    expect(img.style.height).toBe('var(--kh-logo-taille, 40px)');
  });

  it('follows the dark theme only when asked to', () => {
    const { fixture, el } = rendre();
    TestBed.inject(ThemeService).theme.set('dark');
    fixture.detectChanges();
    const src = () => el.querySelector('kh-logo img')!.getAttribute('src');
    expect(src()).toBe('brand/khademni-logo.svg');
    fixture.componentInstance.selonTheme.set(true);
    fixture.detectChanges();
    expect(src()).toBe('brand/khademni-logo-clair.svg');
  });

  it('stays left to right in Arabic, with the Arabic alt', () => {
    TestBed.inject(TranslateService).use('ar');
    const { el } = rendre();
    expect(el.querySelector('kh-logo')!.getAttribute('dir')).toBe('ltr');
    expect(el.querySelector('kh-logo img')!.getAttribute('alt')).toBe('خدمني');
  });
});
