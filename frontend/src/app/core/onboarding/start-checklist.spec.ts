import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { clientChecklist, freelancerChecklist, FreelancerFacts, PORTFOLIO_THRESHOLD, withStates } from './start-checklist';
import { StartChecklistComponent } from '../../shared/components/start-checklist/start-checklist';

const newcomer: FreelancerFacts = { portfolioPercent: 30, dossierSubmitted: false, member: false, firstMission: false };
const states = (steps: { state: string }[]) => steps.map(s => s.state);

describe('Start checklist', () => {
  it('opens only the first step that is not done; the next ones stay locked', () => {
    expect(states(withStates([
      { id: 'A', icon: '', route: '', done: true },
      { id: 'B', icon: '', route: '', done: false },
      { id: 'C', icon: '', route: '', done: false }
    ]))).toEqual(['done', 'current', 'locked']);
  });

  it('freelancer: the portfolio unlocks the dossier at 80 %, not before', () => {
    expect(states(freelancerChecklist(newcomer))).toEqual(['current', 'locked', 'locked', 'locked']);
    expect(states(freelancerChecklist({ ...newcomer, portfolioPercent: PORTFOLIO_THRESHOLD - 10 }))[0]).toBe('current');
    expect(states(freelancerChecklist({ ...newcomer, portfolioPercent: PORTFOLIO_THRESHOLD })))
      .toEqual(['done', 'current', 'locked', 'locked']);
  });

  it('freelancer: the submitted dossier unlocks the follow-up, admission unlocks the first mission', () => {
    const ready = { ...newcomer, portfolioPercent: 90 };
    expect(states(freelancerChecklist({ ...ready, dossierSubmitted: true }))).toEqual(['done', 'done', 'current', 'locked']);
    expect(states(freelancerChecklist({ ...ready, dossierSubmitted: true, member: true })))
      .toEqual(['done', 'done', 'done', 'current']);
  });

  it('freelancer: a founder (member without dossier) has nothing to submit', () => {
    expect(states(freelancerChecklist({ ...newcomer, portfolioPercent: 100, member: true })))
      .toEqual(['done', 'done', 'done', 'current']);
  });

  it('company: need → shortlist → invite → contract, the shortlist leading to the first project', () => {
    const none = { hasProject: false, shortlistSeen: false, hasInvitation: false, hasContract: false };
    expect(states(clientChecklist(none))).toEqual(['current', 'locked', 'locked', 'locked']);
    const withProject = clientChecklist({ ...none, hasProject: true, firstProjectId: 12 });
    expect(states(withProject)).toEqual(['done', 'current', 'locked', 'locked']);
    expect(withProject[1].route).toBe('/client/projects/12');
    expect(states(clientChecklist({ ...none, hasProject: true, shortlistSeen: true })))
      .toEqual(['done', 'done', 'current', 'locked']);
    // An invitation means the shortlist was seen
    expect(states(clientChecklist({ ...none, hasProject: true, hasInvitation: true })))
      .toEqual(['done', 'done', 'done', 'current']);
  });

  it('shows a button for the current step only, and a lock on the next ones', () => {
    TestBed.configureTestingModule({
      imports: [StartChecklistComponent],
      providers: [provideRouter([]), provideTranslateService()]
    });
    const fixture = TestBed.createComponent(StartChecklistComponent);
    fixture.componentRef.setInput('steps', freelancerChecklist({ ...newcomer, portfolioPercent: 80 }));
    fixture.componentRef.setInput('prefix', 'CHECKLIST.FREELANCER.');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('a.go').length).toBe(1);
    expect(el.querySelector('[data-step=DOSSIER] a.go')?.getAttribute('href')).toBe('/freelancer/selection');
    expect(el.querySelector('[data-step=DOSSIER]')?.getAttribute('aria-current')).toBe('step');
    expect(el.querySelector('[data-step=MISSION]')?.textContent).toContain('CHECKLIST.LOCKED');
    expect(el.querySelector('[data-step=PORTFOLIO]')?.getAttribute('data-state')).toBe('done');
  });
});
