import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideToastr } from 'ngx-toastr';
import { of } from 'rxjs';
import { AUTOSAVE_DELAY, DossierWizardComponent } from './dossier-wizard';
import { ConfirmService } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { Dossier } from '../../../../core/models/selection.model';
import { draft } from '../selection-fixtures';
import { environment } from '../../../../../environments/environment';

const url = `${environment.apiUrl}/api/selection`;

function render(dossier: Dossier) {
  TestBed.configureTestingModule({
    imports: [DossierWizardComponent],
    providers: [
      provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(), provideToastr(),
      { provide: ConfirmService, useValue: { ask: () => of(true) } }
    ]
  });
  const fixture: ComponentFixture<DossierWizardComponent> = TestBed.createComponent(DossierWizardComponent);
  fixture.componentRef.setInput('dossier', dossier);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  http.expectOne(`${url}/sponsorship/mine`).flush({ sponsored: false });
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, el: fixture.nativeElement as HTMLElement, http };
}

/** Types into the field of the step shown, like a person would. */
function type(el: HTMLElement, selector: string, value: string): void {
  const field = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
  field.value = value;
  field.dispatchEvent(new Event('input'));
}

describe('DossierWizardComponent', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the progress and opens on the first criterion without proof', () => {
    const { component, el } = render(draft(1));
    expect(component.progress()).toEqual({ done: 1, total: 4, percent: 25 });
    expect(el.querySelector('.fill')?.getAttribute('style')).toContain('width: 25%');
    expect(el.querySelector('.step-title')?.textContent).toContain('Critère 12');
    expect(el.querySelector('input[type=file]')).not.toBeNull();
  });

  it('walks through the steps with Previous and Next', () => {
    const { component, fixture, el } = render(draft(0));
    expect(component.step()?.kind).toBe('TRADE');
    component.go(1);
    fixture.detectChanges();
    expect(el.querySelector('.step-title')?.textContent).toContain('Critère 11');
    component.go(99);
    expect(component.stepIndex()).toBe(1);
    component.go(5);
    fixture.detectChanges();
    expect(component.step()?.kind).toBe('SUBMIT');
    expect(el.querySelector<HTMLButtonElement>('button.submit')?.disabled).toBe(true);
    expect(el.textContent).toContain('Critère 14');
  });

  it('saves the draft by itself once the freelancer stops typing', async () => {
    vi.useFakeTimers();
    const { component, fixture, el, http } = render(draft(3));
    expect(component.step()?.kind === 'CRITERION' && component.step()).toBeTruthy();
    await fixture.whenStable();
    type(el, 'textarea', 'Un');
    type(el, 'textarea', 'Un problème, une solution.');
    expect(component.state(14)).toBe('pending');
    vi.advanceTimersByTime(AUTOSAVE_DELAY);
    const req = http.expectOne(`${url}/dossiers/3/proofs/14`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ value: 'Un problème, une solution.' });
    req.flush(draft(4));
    expect(component.state(14)).toBe('saved');
    expect(component.progress().done).toBe(4);
    http.verify();
  });

  it('does not save a link that is not an address, and says why', async () => {
    vi.useFakeTimers();
    const { component, fixture, el, http } = render(draft(0));
    component.go(1);
    fixture.detectChanges();
    await fixture.whenStable();
    type(el, 'input[type=url]', 'github.com/yasmine');
    vi.advanceTimersByTime(AUTOSAVE_DELAY);
    fixture.detectChanges();
    http.expectNone(`${url}/dossiers/3/proofs/11`);
    expect(el.querySelector('.field-error')?.textContent).toContain('SELECTION.DOSSIER.PROBLEM_URL');
  });

  it('removes the proof when the field is emptied', async () => {
    vi.useFakeTimers();
    const { component, fixture, el, http } = render(draft(1));
    component.go(1);
    fixture.detectChanges();
    await fixture.whenStable();
    type(el, 'input[type=url]', '');
    vi.advanceTimersByTime(AUTOSAVE_DELAY);
    const req = http.expectOne(`${url}/dossiers/3/proofs/11`);
    expect(req.request.method).toBe('DELETE');
    req.flush(draft(0));
    expect(component.progress().done).toBe(0);
  });

  it('uploads a file as soon as it is chosen', () => {
    const { component, http } = render(draft(1));
    const file = new File(['%PDF'], 'lighthouse.pdf', { type: 'application/pdf' });
    component.onFile(component.item()!.criterion, { target: { files: [file], value: 'x' } } as unknown as Event);
    const req = http.expectOne(`${url}/dossiers/3/proofs/12/file`);
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('file')).toBeTruthy();
    req.flush(draft(2));
    expect(component.progress().done).toBe(2);
  });

  it('deposits a complete dossier after confirmation', () => {
    const { component, fixture, el, http } = render(draft(4));
    let deposited: Dossier | undefined;
    component.changed.subscribe(d => (deposited = d));
    expect(component.step()?.kind).toBe('SUBMIT');
    const button = el.querySelector<HTMLButtonElement>('button.submit')!;
    expect(button.disabled).toBe(false);
    button.click();
    const req = http.expectOne(`${url}/dossiers/3/submit`);
    expect(req.request.method).toBe('POST');
    req.flush(draft(4, { status: 'DEPOSE' }));
    fixture.detectChanges();
    expect(deposited?.status).toBe('DEPOSE');
  });

  it('uses an optional referral code', () => {
    const { component, http } = render(draft(0));
    component.referralCode.set(' k7m2qx ');
    component.redeem();
    const req = http.expectOne(`${url}/referral-codes/redeem`);
    expect(req.request.body).toEqual({ code: 'K7M2QX' });
    req.flush({ sponsored: true, sponsorName: 'Mehdi' });
    expect(component.sponsorship()?.sponsorName).toBe('Mehdi');
    expect(component.dossier()?.sponsored).toBe(true);
  });
});
