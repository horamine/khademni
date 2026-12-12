import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { AdminDossierComponent } from './admin-dossier';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm-dialog';
import { draft } from '../../freelancer/selection/selection-fixtures';
import { ReviewView } from '../../../core/models/selection.model';
import { environment } from '../../../../environments/environment';

const url = `${environment.apiUrl}/api/selection/dossiers/3`;

function render() {
  TestBed.configureTestingModule({
    imports: [AdminDossierComponent],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(), provideToastr(),
      { provide: ConfirmService, useValue: { ask: () => of(true) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '3' }) } } }
    ]
  });
  const fixture = TestBed.createComponent(AdminDossierComponent);
  fixture.detectChanges();
  return { fixture, c: fixture.componentInstance, http: TestBed.inject(HttpTestingController) };
}

const review = (id: number, recommendation: 'ADMIS' | 'PAS_ENCORE', submitted = true): ReviewView => ({
  examiner: { id, name: `Examinateur ${id}` }, assignedAt: '2026-12-12T10:00:00',
  ...(submitted ? { submittedAt: '2026-12-13T10:00:00', recommendation, opinions: [11, 12, 13, 14].map(c => ({ criterionId: c, verdict: 'ATTEINT' as const, comment: null })) } : {})
});

describe('AdminDossierComponent', () => {
  it('assigns exactly 2 examiners to a deposited dossier', () => {
    const { c, http } = render();
    http.expectOne(url).flush(draft(4, { status: 'DEPOSE' }));
    http.expectOne(`${url}/eligible-examiners`).flush([{ id: 40, name: 'Mehdi' }, { id: 41, name: 'Ines' }, { id: 1, name: 'Admin' }]);
    expect(c.canAssign()).toBe(true);
    c.toggle(40); c.toggle(41); c.toggle(1);
    expect(c.chosen()).toEqual([40, 41]);
    c.assign();
    const req = http.expectOne(`${url}/examiners`);
    expect(req.request.body).toEqual({ examinerIds: [40, 41] });
  });

  it('decides only once both reviews are in, pre-selecting an agreed recommendation', () => {
    const { c, http } = render();
    http.expectOne(url).flush(draft(4, { status: 'EN_EXAMEN', reviews: [review(40, 'ADMIS'), review(41, 'ADMIS', false)] }));
    expect(c.canDecide()).toBe(false);
    expect(c.canAssign()).toBe(false);

    c['set'](draft(4, { status: 'EN_EXAMEN', reviews: [review(40, 'ADMIS'), review(41, 'ADMIS')] }));
    expect(c.canDecide()).toBe(true);
    expect(c.decision()).toBe('ADMIS');
    c.comment.set(' Bravo. ');
    c.decide();
    const req = http.expectOne(`${url}/decision`);
    expect(req.request.body).toEqual({ decision: 'ADMIS', comment: 'Bravo.' });
  });
});
