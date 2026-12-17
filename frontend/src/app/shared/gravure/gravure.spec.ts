import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { IconeComponent, IconeNom } from './icone';
import { MotifComponent } from './motif';
import { SceneIleComponent } from './scene-ile';
import { SceneRivageComponent } from './scene-rivage';
import { LisiereComponent } from './lisiere';
import { VagueComponent } from './vague';

const ALL: IconeNom[] = ['search', 'message', 'bell', 'sail', 'island', 'heart', 'comment',
  'lighthouse', 'card', 'shield', 'seal', 'plus', 'people', 'gear', 'arrow', 'heart-line'];

@Component({
  standalone: true,
  imports: [SceneRivageComponent, SceneIleComponent, LisiereComponent, VagueComponent, MotifComponent],
  template: `
    <section class="a"><kh-scene-rivage /></section>
    <section class="b"><kh-scene-rivage /></section>
    <kh-lisiere />
    <kh-vague />
    <section class="c"><kh-scene-ile /></section>
    <kh-motif nom="bateau" /><kh-motif nom="phare" /><kh-motif nom="ile" />
  `
})
class PageHost {}

@Component({
  standalone: true,
  imports: [IconeComponent],
  template: `<kh-icone [nom]="nom()" [taille]="26" [label]="label()" />`
})
class IconeHost {
  readonly nom = signal<IconeNom>('search');
  readonly label = signal<string | null>(null);
}

describe('Gravures', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    const t = TestBed.inject(TranslateService);
    t.setTranslation('fr', { GRAVURE: { RIVAGE: 'Gravure du rivage', ILE: "Gravure de l'île" } });
    t.use('fr');
  });

  it('gives the scenes that carry meaning a translated label, and hides the decorative ones', () => {
    const fixture = TestBed.createComponent(PageHost);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const rivage = el.querySelector('kh-scene-rivage svg')!;
    expect(rivage.getAttribute('role')).toBe('img');
    expect(rivage.getAttribute('aria-label')).toBe('Gravure du rivage');
    expect(el.querySelector('kh-scene-ile svg')!.getAttribute('aria-label')).toBe("Gravure de l'île");
    expect(el.querySelector('kh-lisiere svg')!.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('kh-vague')!.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelectorAll('kh-vague svg path[stroke="#2340A8"]').length).toBe(3);
    expect(el.querySelector('kh-vague .bateau')).not.toBeNull();
    el.querySelectorAll('kh-motif').forEach(m => expect(m.getAttribute('aria-hidden')).toBe('true'));
  });

  it('gives every scene its own grain, so two scenes on a page do not share a filter', () => {
    const fixture = TestBed.createComponent(PageHost);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const ids = [...el.querySelectorAll('filter')].map(f => f.id);
    expect(ids.length).toBe(3);
    expect(new Set(ids).size).toBe(3);
    el.querySelectorAll('kh-scene-rivage, kh-scene-ile').forEach(scene => {
      const id = scene.querySelector('filter')!.id;
      expect(scene.querySelector('[filter]')!.getAttribute('filter')).toBe(`url(#${id})`);
    });
  });

  it('crops the scenes rather than squeezing them (preserveAspectRatio slice)', () => {
    const fixture = TestBed.createComponent(PageHost);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('kh-scene-rivage svg')!.getAttribute('preserveAspectRatio')).toBe('xMidYMax slice');
    expect(el.querySelector('kh-scene-ile svg')!.getAttribute('preserveAspectRatio')).toBe('xMaxYMax slice');
  });

  it('draws every engraved icon, decorative unless it has a label', () => {
    const fixture = TestBed.createComponent(IconeHost);
    for (const nom of ALL) {
      fixture.componentInstance.nom.set(nom);
      fixture.detectChanges();
      const svg: SVGElement = fixture.nativeElement.querySelector('svg');
      expect(svg.querySelectorAll('path, circle').length).toBeGreaterThan(0);
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('width')).toBe('26');
    }
    fixture.componentInstance.label.set('Rechercher');
    fixture.detectChanges();
    const svg: SVGElement = fixture.nativeElement.querySelector('svg');
    expect(svg.getAttribute('aria-hidden')).toBeNull();
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Rechercher');
  });

  it('mirrors the speech bubbles in Arabic, not the other icons', () => {
    const fixture = TestBed.createComponent(IconeHost);
    fixture.componentInstance.nom.set('message');
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement.querySelector('kh-icone');
    expect(host.classList).toContain('k-flip-rtl');
    fixture.componentInstance.nom.set('island');
    fixture.detectChanges();
    expect(host.classList).not.toContain('k-flip-rtl');
  });
});
