import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { DossierNotYetComponent } from './dossier-not-yet';
import { draft } from '../selection-fixtures';
import { environment } from '../../../../../environments/environment';

describe('DossierNotYetComponent', () => {
  it('puts the criteria to work on first, with the comments of the examiners', () => {
    const d = draft(4, { status: 'PAS_ENCORE', decisionComment: 'Reviens avec un projet en équipe.' });
    d.items = d.items.map((it, i) => ({
      ...it,
      feedback: i === 2
        ? [{ verdict: 'ATTEINT' }, { verdict: 'PAS_ENCORE', comment: 'La vidéo ne montre pas le téléphone.' }]
        : [{ verdict: 'ATTEINT' }, { verdict: 'ATTEINT' }]
    }));
    TestBed.configureTestingModule({
      imports: [DossierNotYetComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService()]
    });
    const fixture = TestBed.createComponent(DossierNotYetComponent);
    fixture.componentRef.setInput('dossier', d);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/api/selection/promotions`).flush([
      { id: 1, name: 'Djerba', opensOn: '2026-12-01', closesOn: '2027-02-10', open: false, places: [] },
      { id: 2, name: 'Carthage', opensOn: '2099-03-01', closesOn: '2099-04-30', open: false, places: [] }
    ]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const rows = el.querySelectorAll('.criterion');
    expect(rows[0].getAttribute('data-verdict')).toBe('PAS_ENCORE');
    expect(rows[0].textContent).toContain('Critère 13');
    expect(rows[0].textContent).toContain('La vidéo ne montre pas le téléphone.');
    expect(fixture.componentInstance.reached()).toBe(3);
    expect(el.textContent).toContain('Reviens avec un projet en équipe.');
    // Texts written by examiners and admins follow their own direction (Arabic or French)
    rows[0].querySelectorAll('.comments li').forEach(li => expect(li.getAttribute('dir')).toBe('auto'));
    expect(el.querySelector('.word span[dir=auto]')?.textContent).toContain('Reviens avec un projet en équipe.');
    expect(fixture.componentInstance.next()?.name).toBe('Carthage');
    expect(el.querySelector('a.k-btn')?.getAttribute('href')).toContain('/standard?metier=FRONTEND_DEV');
  });
});
