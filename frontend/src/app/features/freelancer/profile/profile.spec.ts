import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';
import { NotifyService } from '../../../core/services/notify.service';
import { environment } from '../../../../environments/environment';
import { checkFile, FreelancerProfileComponent, portfolioNextStep } from './profile';

const MB = 1024 * 1024;
const file = (type: string, size: number) => {
  const f = new File(['x'], 'f', { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

describe('checkFile (before upload)', () => {
  it('accepts JPG, PNG and WebP photos up to 2 MB', () => {
    expect(checkFile(file('image/jpeg', MB), 'image')).toBeNull();
    expect(checkFile(file('image/png', 2 * MB), 'image')).toBeNull();
    expect(checkFile(file('image/webp', 10), 'image')).toBeNull();
  });

  it('refuses other images and photos over 2 MB', () => {
    expect(checkFile(file('image/gif', 10), 'image')).toBe('ERRORS.IMAGE_TYPE_INVALID');
    expect(checkFile(file('image/svg+xml', 10), 'image')).toBe('ERRORS.IMAGE_TYPE_INVALID');
    expect(checkFile(file('image/png', 2 * MB + 1), 'image')).toBe('ERRORS.IMAGE_TOO_LARGE');
  });

  it('accepts only PDF CVs up to 5 MB', () => {
    expect(checkFile(file('application/pdf', 5 * MB), 'cv')).toBeNull();
    expect(checkFile(file('application/msword', 10), 'cv')).toBe('ERRORS.CV_TYPE_INVALID');
    expect(checkFile(file('application/pdf', 5 * MB + 1), 'cv')).toBe('ERRORS.CV_TOO_LARGE');
  });
});

describe('FreelancerProfileComponent: the city', () => {
  const api = environment.apiUrl;
  const profile = {
    id: 31, name: 'Yasmine Trabelsi', email: 'y@example.tn', role: 'FREELANCER', skills: ['Angular'],
    experienceYears: 3, availability: 40, city: null, jobTitle: null, dailyRate: null,
    availabilityStatus: 'AVAILABLE', bio: null, githubUrl: null, behanceUrl: null, linkedinUrl: null,
    websiteUrl: null, photoUrl: null, hasCv: false, ratingAverage: null, ratingCount: 0
  };

  async function open() {
    TestBed.configureTestingModule({
      imports: [FreelancerProfileComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(),
        { provide: AuthService, useValue: { userId: () => 31 } },
        { provide: NotifyService, useValue: { success: () => undefined, error: () => undefined, next: () => undefined } }]
    });
    const fixture = TestBed.createComponent(FreelancerProfileComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${api}/api/freelancers/31`).flush(profile);
    http.expectOne(`${api}/api/freelancers/31/realisations`).flush([]);
    http.match(`${api}/api/freelancers/31/completion`).forEach(r => r.flush({ percent: 80, missing: ['CITY'] }));
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, http, el: fixture.nativeElement as HTMLElement };
  }

  it('saves the city chosen in the list', async () => {
    const { fixture, http, el } = await open();
    (el.querySelector('mat-select[formcontrolname=city] .mat-mdc-select-trigger') as HTMLElement).click();
    fixture.detectChanges();
    const options = Array.from(document.querySelectorAll('mat-option')) as HTMLElement[];
    expect(options.length).toBe(25); // "—" and the 24 governorates
    options.find(o => o.textContent?.includes('CITIES.SFAX'))!.click();
    fixture.detectChanges();

    (el.querySelector('form.main-form button[type=submit]') as HTMLElement).click();
    const put = http.expectOne(r => r.method === 'PUT' && r.url === `${api}/api/freelancers/31`);
    expect(put.request.body.city).toBe('SFAX');
    put.flush({ ...profile, city: 'SFAX' });
    expect(fixture.componentInstance.form.controls.city.value).toBe('SFAX');
  });

  it('sends no city when "—" is chosen', async () => {
    const { fixture, http, el } = await open();
    fixture.componentInstance.form.controls.city.setValue('SFAX');
    (el.querySelector('mat-select[formcontrolname=city] .mat-mdc-select-trigger') as HTMLElement).click();
    fixture.detectChanges();
    (document.querySelector('mat-option') as HTMLElement).click();
    (el.querySelector('form.main-form button[type=submit]') as HTMLElement).click();
    expect(http.expectOne(r => r.method === 'PUT').request.body.city).toBeNull();
  });
});

describe('After saving the portfolio: the next step', () => {
  const at = (percent: number, missing: string[]) => ({ percent, missing, threshold: 80, publicProfile: percent >= 80 });

  it('under 80 %, the first thing missing', () => {
    expect(portfolioNextStep(at(60, ['PHOTO', 'CV']), false)).toEqual({ key: 'NEXT.STEP.ADD', item: 'PHOTO' });
  });

  it('from 80 %, the dossier; once a member, the missions', () => {
    expect(portfolioNextStep(at(80, ['CV', 'LINKS']), false)).toEqual({ key: 'NEXT.STEP.DOSSIER' });
    expect(portfolioNextStep(at(100, []), true)).toEqual({ key: 'NEXT.STEP.MISSIONS' });
  });
});
