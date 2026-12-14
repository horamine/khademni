import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideTranslateService } from '@ngx-translate/core';
import { provideToastr } from 'ngx-toastr';
import { FreelancerProjectsComponent, splitByTrade } from './projects';
import { Project } from '../../../core/models/project.model';
import { environment } from '../../../../environments/environment';

const api = environment.apiUrl;
const project = { id: 9, title: 'Site vitrine', description: 'Un site', budget: 1200, status: 'OPEN', requiredSkills: [] };

function render(membership: object | null, projects: object[] = [project], applications: object[] = []) {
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
  http.expectOne(`${api}/api/projects/open`).flush(projects);
  http.expectOne(`${api}/api/applications/freelancer/7`).flush(applications);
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

  it('does not offer to apply again where the member already applied (an accepted invitation too)', () => {
    const el = render({ userId: 7, memberNumber: 'KH-2026-0001', founder: false, admittedOn: '2026-12-12' },
      [project], [{ id: 70, projectId: 9, freelancerId: 7, status: 'PENDING' }]);
    expect(el.textContent).not.toContain('BROWSE.APPLY');
    expect(el.textContent).toContain('BROWSE.SENT');
  });

  it('shows the projects of the métier of the member first', () => {
    const trade = { id: 1, code: 'FRONTEND_DEV', nameFr: 'Développeur front-end', nameAr: 'مطوّر واجهات' };
    const el = render({ userId: 7, memberNumber: 'KH-2026-0001', founder: false, admittedOn: '2026-12-12', trade },
      [{ ...project, id: 9, title: 'Logo', tradeCode: 'UI_DESIGNER' }, { ...project, id: 10, title: 'Site vitrine', tradeCode: 'FRONTEND_DEV' }]);
    expect(el.querySelector('[data-group=mine]')?.textContent).toContain('BROWSE.MY_TRADE');
    expect(el.querySelector('[data-group=others]')?.textContent).toContain('BROWSE.OTHER_PROJECTS');
    const titles = Array.from(el.querySelectorAll('mat-card-title')).map(t => t.textContent?.trim());
    expect(titles).toEqual(['Site vitrine', 'Logo']);
  });
});

const p = (id: number, tradeCode: string | null): Project =>
  ({ id, title: 'P' + id, description: '', requiredSkills: [], budget: 1000, tradeCode });

describe('splitByTrade ("Parcourir les projets")', () => {
  const projects = [p(1, 'UI_DESIGNER'), p(2, 'FRONTEND_DEV'), p(3, null), p(4, 'FRONTEND_DEV')];

  it('shows the projects of my métier first, in their order', () => {
    const { mine, others } = splitByTrade(projects, 'FRONTEND_DEV');
    expect(mine.map(x => x.id)).toEqual([2, 4]);
    expect(others.map(x => x.id)).toEqual([1, 3]);
  });

  it('keeps every project in one list without a métier', () => {
    expect(splitByTrade(projects, null)).toEqual({ mine: [], others: projects });
  });
});
