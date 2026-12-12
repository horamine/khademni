import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideToastr } from 'ngx-toastr';
import { ExaminationComponent, reviewReady } from './examination';
import { draft } from '../../freelancer/selection/selection-fixtures';
import { environment } from '../../../../environments/environment';

const url = `${environment.apiUrl}/api/selection/dossiers/3`;

describe('ExaminationComponent', () => {
  afterEach(() => localStorage.clear());

  it('needs a verdict on every criterion and a recommendation', () => {
    expect(reviewReady([1, 2], { 1: { verdict: 'ATTEINT', comment: '' } }, 'ADMIS')).toBe(false);
    expect(reviewReady([1, 2], { 1: { verdict: 'ATTEINT', comment: '' }, 2: { verdict: 'PAS_ENCORE', comment: '' } }, null)).toBe(false);
    expect(reviewReady([1, 2], { 1: { verdict: 'ATTEINT', comment: '' }, 2: { verdict: 'PAS_ENCORE', comment: '' } }, 'PAS_ENCORE')).toBe(true);
  });

  it('sends an opinion per criterion and a recommendation', () => {
    localStorage.setItem('auth', JSON.stringify({ token: 't', userId: 40, email: 'm@x.tn', role: 'FREELANCER', name: 'Mehdi' }));
    TestBed.configureTestingModule({
      imports: [ExaminationComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(), provideToastr(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '3' }) } } }
      ]
    });
    const fixture = TestBed.createComponent(ExaminationComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(url).flush(draft(4, {
      status: 'EN_EXAMEN', sponsored: true,
      reviews: [{ examiner: { id: 40, name: 'Mehdi' }, assignedAt: '2026-12-12T10:00:00' }]
    }));
    fixture.detectChanges();
    const c = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;
    expect(c.editable()).toBe(true);
    expect(el.textContent).toContain('SELECTION.EXAM.SPONSORED_HINT');
    expect(el.querySelectorAll('app-proof-view').length).toBe(4);

    [11, 12, 13].forEach(id => c.setVerdict(id, 'ATTEINT'));
    c.recommendation.set('ADMIS');
    expect(c.ready()).toBe(false);
    c.setVerdict(14, 'PAS_ENCORE');
    c.setComment(14, '  Explique davantage le pourquoi. ');
    expect(c.ready()).toBe(true);
    c.send();
    const req = http.expectOne(`${url}/review`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.recommendation).toBe('ADMIS');
    expect(req.request.body.opinions).toContainEqual({ criterionId: 14, verdict: 'PAS_ENCORE', comment: 'Explique davantage le pourquoi.' });
    expect(req.request.body.opinions).toContainEqual({ criterionId: 11, verdict: 'ATTEINT', comment: null });
  });
});
