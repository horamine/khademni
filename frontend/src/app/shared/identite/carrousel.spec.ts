import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { ThemeService } from '../../core/services/theme.service';
import { CarrouselComponent } from './carrousel';

@Component({
  standalone: true,
  imports: [CarrouselComponent],
  template: `
    <kh-carrousel titre="T.UNE" titreAr="T.UNE_AR" kicker="T.KICKER" icone="lighthouse" [points]="points()">
      <a khCarrouselAction href="/une">Tout voir</a>
      @for (c of cartes(); track c) {
        <article class="carte">{{ c }}</article>
      }
    </kh-carrousel>
  `
})
class Host {
  readonly points = signal(true);
  readonly cartes = signal(['Promotion Djerba', 'Talent de la semaine', 'Mission à la une']);
}

/** Gives the row a layout jsdom does not compute: cards of 300 px, a gap of 20, 600 px visible. */
function mise(el: HTMLElement, { largeur = 600, total = 960, position = 0, rtl = false } = {}) {
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: largeur });
  Object.defineProperty(el, 'scrollWidth', { configurable: true, value: total });
  el.scrollLeft = rtl ? -position : position;
  el.querySelectorAll<HTMLElement>('.carte').forEach(c => {
    c.getBoundingClientRect = () => ({ width: 300 } as DOMRect);
  });
  el.style.columnGap = '20px';
  el.style.direction = rtl ? 'rtl' : 'ltr';
  el.dispatchEvent(new Event('scroll'));
}

describe('<kh-carrousel>', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideTranslateService()]
    });
    const t = TestBed.inject(TranslateService);
    t.setTranslation('fr', {
      KH: { CARROUSEL: { ROLE: 'carrousel', PRECEDENT: 'Précédent', SUIVANT: 'Suivant', ALLER: 'Carte {{n}} sur {{total}}' } },
      T: { UNE: 'Ce qui se passe sur Khademni', UNE_AR: 'الجديد في خدمني', KICKER: 'À la une' }
    });
    t.use('fr');
    TestBed.inject(ThemeService).lang.set('fr');
  });

  function monter() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const piste = el.querySelector<HTMLElement>('.piste')!;
    return { fixture, el, piste };
  }

  it('is a labelled carousel: kicker, title with its Arabic name, its action and its cards', () => {
    const { el, piste } = monter();
    const section = el.querySelector('section')!;
    expect(section.getAttribute('aria-roledescription')).toBe('carrousel');
    const h2 = el.querySelector('h2')!;
    expect(section.getAttribute('aria-labelledby')).toBe(h2.id);
    expect(h2.textContent).toContain('Ce qui se passe sur Khademni');
    expect(h2.querySelector('[lang="ar"]')!.textContent!.trim()).toBe('الجديد في خدمني');
    expect(el.querySelector('.kicker')!.textContent!.trim()).toBe('À la une');
    expect(el.querySelector('.actions a')!.textContent).toBe('Tout voir');
    expect(piste.querySelectorAll('.carte').length).toBe(3);
    expect(el.querySelector('kh-carrousel')!.classList).toContain('kh-partie');
  });

  it('hides the Arabic name in Arabic, where the title already says it', () => {
    TestBed.inject(ThemeService).lang.set('ar');
    const { el } = monter();
    expect(el.querySelector('h2 [lang="ar"]')).toBeNull();
  });

  it('shows no button while every card fits', () => {
    const { fixture, el, piste } = monter();
    mise(piste, { largeur: 1000, total: 1000 });
    fixture.detectChanges();
    expect(el.querySelector('.fleche')).toBeNull();
  });

  it('moves one card forward or back, and stops the buttons at the ends', () => {
    const { fixture, el, piste } = monter();
    mise(piste);
    fixture.detectChanges();
    const [precedent, suivant] = Array.from(el.querySelectorAll<HTMLButtonElement>('.fleche'));
    expect(precedent.getAttribute('aria-label')).toBe('Précédent');
    expect(precedent.getAttribute('aria-controls')).toBe(piste.id);
    expect(precedent.disabled).toBe(true);
    expect(suivant.disabled).toBe(false);

    const scrollBy = vi.fn();
    piste.scrollBy = scrollBy as unknown as typeof piste.scrollBy;
    suivant.click();
    expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 320 }));

    mise(piste, { position: 360 });
    fixture.detectChanges();
    expect(precedent.disabled).toBe(false);
    expect(suivant.disabled).toBe(true);
    precedent.click();
    expect(scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: -320 }));
  });

  it('runs from the right in Arabic: « Suivant » scrolls towards negative positions', () => {
    const { fixture, el, piste } = monter();
    mise(piste, { rtl: true, position: 320 });
    fixture.detectChanges();
    const [precedent, suivant] = Array.from(el.querySelectorAll<HTMLButtonElement>('.fleche'));
    expect(precedent.disabled).toBe(false);
    expect(suivant.disabled).toBe(false);
    const scrollBy = vi.fn();
    piste.scrollBy = scrollBy as unknown as typeof piste.scrollBy;
    suivant.click();
    expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: -320 }));
  });

  it('puts one dot per card, marks the current one and goes to the one clicked', () => {
    const { fixture, el, piste } = monter();
    mise(piste, { position: 320 });
    fixture.detectChanges();
    const points = Array.from(el.querySelectorAll<HTMLButtonElement>('.point'));
    expect(points.length).toBe(3);
    expect(points[1].getAttribute('aria-current')).toBe('true');
    expect(points[0].getAttribute('aria-current')).toBeNull();
    expect(points[2].getAttribute('aria-label')).toBe('Carte 3 sur 3');

    const scrollTo = vi.fn();
    piste.scrollTo = scrollTo as unknown as typeof piste.scrollTo;
    points[2].click();
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ left: 640 }));
  });

  it('counts the cards again when they arrive after the data', async () => {
    const { fixture, el } = monter();
    fixture.componentInstance.cartes.set(['Une', 'Deux', 'Trois', 'Quatre']);
    fixture.detectChanges();
    await new Promise(r => setTimeout(r));
    fixture.detectChanges();
    expect(el.querySelectorAll('.point').length).toBe(4);
  });

  it('shows no dot unless asked', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.points.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.points')).toBeNull();
  });
});
