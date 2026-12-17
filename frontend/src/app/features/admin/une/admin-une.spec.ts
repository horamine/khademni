import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import fr from '../../../../../public/assets/i18n/fr.json';
import { Banner } from '../../../core/models/social.model';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { environment } from '../../../../environments/environment';
import { AdminUneComponent, LIEN_INTERNE } from './admin-une';

const api = `${environment.apiUrl}/api/admin/une`;

const banniere = (id: number, active: boolean, extra: Partial<Banner> = {}): Banner => ({
  id, tone: 'NUIT', kickerFr: 'Promotion Djerba', kickerAr: null, titleFr: `Bannière ${id}`, titleAr: null,
  textFr: 'Dépose tes trois meilleurs projets.', textAr: null, ctaFr: 'Candidater', ctaAr: null,
  link: '/freelancer/selection', position: id, active, ...extra
});

describe('AdminUneComponent', () => {
  let confirmer: boolean;

  beforeEach(() => {
    confirmer = true;
    TestBed.configureTestingModule({
      imports: [AdminUneComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideTranslateService(), provideToastr(), provideNoopAnimations(),
        { provide: ConfirmService, useValue: { ask: () => of(confirmer) } }
      ]
    });
    const t = TestBed.inject(TranslateService);
    t.setTranslation('fr', fr);
    t.use('fr');
  });

  function monter(list: Banner[]) {
    const fixture = TestBed.createComponent(AdminUneComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(api).flush(list);
    fixture.detectChanges();
    return { fixture, http, el: fixture.nativeElement as HTMLElement };
  }

  const boutons = (el: HTMLElement, texte: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].filter(b => b.textContent!.trim() === texte);

  it('lists the banners with how many are on the home page, out of 5', () => {
    const { el } = monter([banniere(1, true, { titleAr: 'باب الترشّح مفتوح.' }), banniere(2, false, { tone: 'SABLE' })]);
    expect(el.querySelector('h1')!.textContent).toBe('À la une');
    expect(el.querySelector('kh-bloc:last-of-type h2')!.textContent).toContain("Bannières · 1 sur 5 à l'accueil");
    const lignes = [...el.querySelectorAll('.ligne')];
    expect(lignes.length).toBe(2);
    expect(lignes[0].querySelector('.apercu')!.getAttribute('data-ton')).toBe('NUIT');
    expect(lignes[0].querySelector('.titre-ar')!.textContent).toBe('باب الترشّح مفتوح.');
    expect(lignes[0].querySelector('.etat')!.textContent!.trim()).toBe("Sur l'accueil");
    expect(lignes[1].classList).toContain('cachee');
    expect(lignes[1].querySelector('.etat')!.textContent!.trim()).toBe('Cachée');
  });

  it('says so when there is no banner yet', () => {
    const { el } = monter([]);
    expect(el.querySelector('.vide')!.textContent).toContain('Aucune bannière');
  });

  it('writes a new banner, the Arabic texts optional, and only with a link of Khademni', () => {
    const { fixture, http, el } = monter([]);
    boutons(el, 'Nouvelle bannière')[0].click();
    fixture.detectChanges();
    const c = fixture.componentInstance;
    const d = c.brouillon()!;
    expect(d.active).toBe(true);
    Object.assign(d, {
      tone: 'COBALT', kickerFr: 'Talent de la semaine', titleFr: 'Yasmine Trabelsi',
      textFr: 'Sa boutique bilingue est en ligne.', ctaFr: 'Voir son portfolio', link: 'https://ailleurs.example'
    });
    expect(c.valide(d)).toBe(false);
    d.link = '/freelancers/3';
    expect(c.valide(d)).toBe(true);

    c.enregistrer();
    const post = http.expectOne(r => r.method === 'POST' && r.url === api);
    expect(post.request.body).toEqual(expect.objectContaining({
      tone: 'COBALT', titleFr: 'Yasmine Trabelsi', titleAr: '', link: '/freelancers/3', active: true
    }));
    expect(post.request.body.id).toBeUndefined();
    post.flush(banniere(3, true));
    http.expectOne(api).flush([banniere(3, true)]);
    fixture.detectChanges();
    expect(c.brouillon()).toBeNull();
    expect(el.querySelectorAll('.ligne').length).toBe(1);
  });

  it('shows or hides a banner, and cannot show a sixth one', () => {
    const cinq = [1, 2, 3, 4, 5].map(i => banniere(i, true));
    const { fixture, http, el } = monter([...cinq, banniere(6, false)]);
    expect(el.querySelector('.complet')).not.toBeNull();
    const montrer = boutons(el, 'Montrer')[0];
    expect(montrer.disabled).toBe(true);

    boutons(el, 'Cacher')[0].click();
    const put = http.expectOne(r => r.method === 'PUT' && r.url === `${api}/1`);
    expect(put.request.body).toEqual(expect.objectContaining({ active: false, titleFr: 'Bannière 1' }));
    put.flush(banniere(1, false));
    fixture.detectChanges();
    expect(el.querySelector('.complet')).toBeNull();
    expect(boutons(el, 'Montrer').every(b => !b.disabled)).toBe(true);
  });

  it('edits a banner with its texts, and deletes one after asking', () => {
    const { fixture, http, el } = monter([banniere(1, true), banniere(2, false)]);
    boutons(el, 'Modifier')[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.brouillon()!.id).toBe(2);
    expect(fixture.componentInstance.brouillon()!.titleAr).toBe('');

    confirmer = false;
    boutons(el, 'Supprimer')[0].click();
    http.expectNone(`${api}/1`);
    confirmer = true;
    boutons(el, 'Supprimer')[0].click();
    http.expectOne(r => r.method === 'DELETE' && r.url === `${api}/1`).flush(null);
    fixture.detectChanges();
    expect(el.querySelectorAll('.ligne').length).toBe(1);
  });

  it('accepts only the paths of Khademni as links', () => {
    for (const ok of ['/', '/freelancers/3', '/missions?trade=3#haut']) expect(LIEN_INTERNE.test(ok)).toBe(true);
    for (const ko of ['https://x.example', '//x.example', '/\\x.example', 'javascript:alert(1)', '/a b', '/"x']) {
      expect(LIEN_INTERNE.test(ko)).toBe(false);
    }
  });
});
