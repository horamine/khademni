import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { ThemeService } from '../../core/services/theme.service';
import { BlocComponent } from './bloc';
import { NoteComponent } from './note';
import { RouteComponent } from './route';
import { HORIZON, SceneComponent, SceneType, traitsDeMer } from './scene';

@Component({
  standalone: true,
  imports: [SceneComponent],
  template: `<kh-scene [type]="type()"><h1>Bonjour Salma</h1></kh-scene>`
})
class SceneHost {
  readonly type = signal<SceneType>('freelance');
}

@Component({
  standalone: true,
  imports: [RouteComponent],
  template: `<kh-route [valeur]="valeur()" [payee]="payee()" />`
})
class RouteHost {
  readonly valeur = signal(70);
  readonly payee = signal(false);
}

@Component({
  standalone: true,
  imports: [BlocComponent, NoteComponent],
  template: `
    <kh-bloc titre="T.MISSIONS" titreAr="T.MISSIONS_AR" icone="island">
      <a khBlocAction href="#">Tout voir</a>
      <p class="corps">Contenu</p>
    </kh-bloc>
    <kh-note texte="T.ESCALE" [params]="{ date: '20 décembre' }" />
  `
})
class BlocHost {}

describe('Identité renforcée', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTranslateService(), provideHttpClient(), provideHttpClientTesting()]
    });
    const t = TestBed.inject(TranslateService);
    t.setTranslation('fr', {
      KH: {
        SCENE: { FIL: 'La traversée', FREELANCE: 'Ta route', ENTREPRISE: 'Ton port', ADMIN: 'Le phare' },
        ROUTE: { LABEL: 'Avancement {{value}} %', LABEL_PAID: 'Avancement {{value}} %, mission payée' }
      },
      T: { MISSIONS: 'Mes missions', MISSIONS_AR: 'مهماتي', ESCALE: 'prochaine escale : le {{date}}' }
    });
    t.use('fr');
  });

  describe('<kh-scene>', () => {
    it('writes the kicker of each space above the content of the page', () => {
      const fixture = TestBed.createComponent(SceneHost);
      const kickers: Record<SceneType, string> = {
        fil: 'La traversée', freelance: 'Ta route', entreprise: 'Ton port', admin: 'Le phare'
      };
      for (const [type, kicker] of Object.entries(kickers) as [SceneType, string][]) {
        fixture.componentInstance.type.set(type);
        fixture.detectChanges();
        const el: HTMLElement = fixture.nativeElement;
        expect(el.querySelector('.surtitre')!.textContent!.trim()).toBe(kicker);
        expect(el.querySelector('kh-scene')!.getAttribute('data-type')).toBe(type);
      }
      expect(fixture.nativeElement.querySelector('.texte h1').textContent).toBe('Bonjour Salma');
    });

    it('draws a decorative scene: sea of fine lines, sun in rings, the lighthouse only for the admin', () => {
      const fixture = TestBed.createComponent(SceneHost);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      const svg = el.querySelector('kh-scene svg')!;
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(el.querySelectorAll('path.mer').length).toBeGreaterThan(60);
      expect(el.querySelectorAll('path.soleil').length).toBe(4);
      const freelance = svg.innerHTML;

      fixture.componentInstance.type.set('admin');
      fixture.detectChanges();
      expect(svg.innerHTML).not.toBe(freelance);
      // The beams of the lighthouse
      expect(el.querySelectorAll('path[d^="M620 222"]').length).toBe(3);
    });

    it('gives each scene its own gradients and mask', () => {
      const a = TestBed.createComponent(SceneHost);
      const b = TestBed.createComponent(SceneHost);
      a.detectChanges();
      b.detectChanges();
      const id = (f: typeof a) => f.nativeElement.querySelector('mask').id;
      expect(id(a)).not.toBe(id(b));
    });
  });

  describe('traitsDeMer', () => {
    it('draws the same sea at every visit, under the horizon, thinner going down', () => {
      const sea = traitsDeMer('fil');
      expect(traitsDeMer('fil')).toEqual(sea);
      expect(traitsDeMer('admin')).not.toEqual(sea);
      expect(sea.every(t => t.y > HORIZON && t.y < 380 && t.x2 > t.x1)).toBe(true);
      const first = sea[0];
      const last = sea[sea.length - 1];
      expect(last.y).toBeGreaterThan(first.y);
      expect(last.largeur).toBeLessThan(first.largeur);
    });
  });

  describe('<kh-route>', () => {
    it('reads « Avancement 70 % » and moves the boat toward the island', () => {
      const fixture = TestBed.createComponent(RouteHost);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      const route = el.querySelector('[role="img"]')!;
      expect(route.getAttribute('aria-label')).toBe('Avancement 70 %');
      expect(el.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
      const at70 = el.querySelector('.bateau')!.getAttribute('transform');
      expect(el.querySelector('.ile')).not.toBeNull();

      fixture.componentInstance.valeur.set(20);
      fixture.detectChanges();
      expect(el.querySelector('.bateau')!.getAttribute('transform')).not.toBe(at70);
      expect(route.getAttribute('aria-label')).toBe('Avancement 20 %');
    });

    it('ends on a green dot once the mission is paid, and keeps the value between 0 and 100', () => {
      const fixture = TestBed.createComponent(RouteHost);
      fixture.componentInstance.valeur.set(140);
      fixture.componentInstance.payee.set(true);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('[role="img"]')!.getAttribute('aria-label')).toBe('Avancement 100 %, mission payée');
      expect(el.querySelector('circle.point')!.getAttribute('fill')).toBe('#2E7D4F');
      expect(el.querySelector('.bateau')).toBeNull();
    });
  });

  describe('<kh-bloc> and <kh-note>', () => {
    it('heads a part with its engraving, its title and its Arabic name', () => {
      const fixture = TestBed.createComponent(BlocHost);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      const bloc = el.querySelector('kh-bloc')!;
      expect(bloc.classList).toContain('kh-verre');
      expect(bloc.classList).toContain('kh-partie');
      const h2 = bloc.querySelector('h2')!;
      expect(h2.textContent!.replace(/\s+/g, ' ').trim()).toBe('Mes missions مهماتي');
      expect(h2.querySelector('[lang="ar"]')!.textContent!.trim()).toBe('مهماتي');
      expect(h2.querySelector('kh-icone')!.getAttribute('data-nom')).toBe('island');
      expect(bloc.querySelector('.kh-repere')!.getAttribute('aria-hidden')).toBe('true');
      expect(bloc.querySelector('.tete a')!.textContent).toBe('Tout voir');
      expect(bloc.querySelector('.corps')).not.toBeNull();
    });

    it('does not repeat the Arabic name when the page is in Arabic', () => {
      TestBed.inject(ThemeService).lang.set('ar');
      const fixture = TestBed.createComponent(BlocHost);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('kh-bloc h2 [lang="ar"]')).toBeNull();
    });

    it('writes a translated handwritten note, hidden from screen readers', () => {
      const fixture = TestBed.createComponent(BlocHost);
      fixture.detectChanges();
      const note: HTMLElement = fixture.nativeElement.querySelector('kh-note');
      expect(note.getAttribute('aria-hidden')).toBe('true');
      expect(note.textContent!.trim()).toBe('prochaine escale : le 20 décembre');
    });
  });
});
