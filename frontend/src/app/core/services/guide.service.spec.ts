import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GuideService } from './guide.service';
import { ProgressService } from './progress.service';
import { tourFor } from '../onboarding/tours';
import { place } from '../../shared/components/guide-bubble/guide-bubble';
import { environment } from '../../../environments/environment';

const url = `${environment.apiUrl}/api/users/me/progress`;

function setUp() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { guide: TestBed.inject(GuideService), http: TestBed.inject(HttpTestingController) };
}

describe('Bubble guide', () => {
  it('finds the tour of a page, project pages included', () => {
    expect(tourFor('/freelancer/dashboard')?.id).toBe('freelancer-dashboard');
    expect(tourFor('/freelancer/portfolio?x=1#top')?.id).toBe('portfolio');
    expect(tourFor('/client/projects/42')?.id).toBe('client-project');
    expect(tourFor('/client/projects/new')).toBeNull();
    expect(tourFor('/messages')).toBeNull();
  });

  it('starts on the first visit, and is remembered on the server once finished', () => {
    const { guide, http } = setUp();
    guide.visit('/freelancer/portfolio');
    http.expectOne(url).flush([]);
    expect(guide.tour()?.id).toBe('portfolio');
    expect(guide.step()?.target).toBe('completion');

    guide.next();
    expect(guide.step()?.target).toBe('realisations');
    guide.finish();
    expect(guide.tour()).toBeNull();
    const put = http.expectOne(`${url}/tour.portfolio`);
    expect(put.request.method).toBe('PUT');
    put.flush(['tour.portfolio']);

    // Next visit: nothing replays, and the keys are not fetched again
    guide.visit('/freelancer/portfolio');
    http.expectNone(url);
    expect(guide.tour()).toBeNull();
  });

  it('does not start when the server says this user has seen it (another device)', () => {
    const { guide, http } = setUp();
    guide.visit('/client/dashboard');
    http.expectOne(url).flush(['tour.client-dashboard']);
    expect(guide.tour()).toBeNull();
  });

  it('the last « Suivant » ends the tour like « Passer »', () => {
    const { guide, http } = setUp();
    guide.visit('/freelancer/selection');
    http.expectOne(url).flush([]);
    guide.next();
    expect(guide.isLast()).toBe(true);
    guide.next();
    expect(guide.tour()).toBeNull();
    http.expectOne(`${url}/tour.selection`).flush([]);
  });

  it('the « ? » button replays a tour already seen', () => {
    const { guide, http } = setUp();
    TestBed.inject(ProgressService).keys.set(new Set(['tour.client-dashboard']));
    expect(guide.replay('/client/dashboard')).toBe(true);
    expect(guide.tour()?.id).toBe('client-dashboard');
    expect(guide.replay('/messages')).toBe(false);
    http.verify();
  });

  it('leaving the page closes the tour without marking it: it comes back next time', () => {
    const { guide, http } = setUp();
    guide.visit('/freelancer/dashboard');
    http.expectOne(url).flush([]);
    guide.visit('/messages');
    expect(guide.tour()).toBeNull();
    http.expectNone(`${url}/tour.freelancer-dashboard`);
  });

  it('places the bubble under the element, or above it near the bottom, inside a 390 px screen', () => {
    const view = { width: 390, height: 800 };
    const top = place(new DOMRect(20, 100, 350, 60), view, 120);
    expect(top.below).toBe(true);
    expect(top.bubble.left).toBeGreaterThanOrEqual(12);
    expect(top.bubble.left + top.bubble.width).toBeLessThanOrEqual(378);
    const bottom = place(new DOMRect(300, 700, 80, 40), view, 120);
    expect(bottom.below).toBe(false);
    expect(bottom.bubble.top + 120).toBeLessThanOrEqual(700);
  });
});
