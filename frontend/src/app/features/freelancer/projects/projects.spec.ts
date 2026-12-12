import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideTranslateService } from '@ngx-translate/core';
import { provideToastr } from 'ngx-toastr';
import { FreelancerProjectsComponent } from './projects';
import { environment } from '../../../../environments/environment';

const api = environment.apiUrl;
const project = { id: 9, title: 'Site vitrine', description: 'Un site', budget: 1200, status: 'OPEN', requiredSkills: [] };

function render(membership: object | null) {
  localStorage.setItem('auth', JSON.stringify({ token: 't', userId: 7, email: 'y@x.tn', role: 'FREELANCER', name: 'Yasmine' }));
  TestBed.configureTestingModule({
    imports: [FreelancerProjectsComponent],
    providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(), provideToastr(), provideNoopAnimations()]
  });
  const fixture = TestBed.createComponent(FreelancerProjectsComponent);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  const m = http.expectOne(`${api}/api/selection/members/7`);
  if (membership) m.flush(membership); else m.flush({}, { status: 404, statusText: 'Not Found' });
  http.expectOne(`${api}/api/projects/open`).flush([project]);
  http.match(() => true).forEach(r => r.flush([]));
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('FreelancerProjectsComponent', () => {
  afterEach(() => localStorage.clear());

  it('invites non-members to join Khademni instead of applying', () => {
    const el = render(null);
    expect(el.querySelector('[data-join]')?.textContent).toContain('BROWSE.JOIN');
    expect(el.querySelector('[data-join-banner]')).not.toBeNull();
    expect(el.textContent).not.toContain('BROWSE.APPLY');
  });

  it('lets members apply', () => {
    const el = render({ userId: 7, memberNumber: 'KH-2026-0001', founder: false, admittedOn: '2026-12-12' });
    expect(el.querySelector('[data-join]')).toBeNull();
    expect(el.textContent).toContain('BROWSE.APPLY');
  });
});
