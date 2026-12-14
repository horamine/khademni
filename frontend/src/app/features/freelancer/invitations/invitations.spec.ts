import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { FreelancerInvitationsComponent } from './invitations';
import { NotifyService } from '../../../core/services/notify.service';
import { Invitation } from '../../../core/models/invitation.model';
import { ProjectStatus } from '../../../core/models/project.model';
import { environment } from '../../../../environments/environment';

const api = environment.apiUrl;
const invitation = (id: number, over: Partial<Invitation> = {}): Invitation => ({
  id, projectId: 4, projectTitle: 'Site vitrine', projectBudget: 1500, projectDeadline: null, projectStatus: ProjectStatus.OPEN,
  tradeCode: 'FRONTEND_DEV', freelancerId: 31, freelancerName: 'Yasmine', clientId: 6, companyName: 'Dar Sfax',
  message: 'Votre portfolio nous plaît.', status: 'PENDING', createdAt: '2026-12-14T10:00:00+01:00', answeredAt: null,
  applicationId: null, ...over
});

describe('FreelancerInvitationsComponent', () => {
  function render(list: Invitation[]) {
    const success = vi.fn();
    TestBed.configureTestingModule({
      imports: [FreelancerInvitationsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(),
        { provide: NotifyService, useValue: { success } }]
    });
    const fixture = TestBed.createComponent(FreelancerInvitationsComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${api}/api/invitations/mine`).flush(list);
    fixture.detectChanges();
    return { fixture, http, success, el: fixture.nativeElement as HTMLElement };
  }

  it('shows the invitation with the word of the company, and accepts it', () => {
    const { fixture, http, success, el } = render([invitation(1)]);
    expect(el.textContent).toContain('Dar Sfax');
    expect(el.querySelector('blockquote')?.textContent).toContain('Votre portfolio nous plaît.');
    expect(el.querySelector('blockquote')?.getAttribute('dir')).toBe('auto');

    (el.querySelector('[data-accept]') as HTMLButtonElement).click();
    http.expectOne(r => r.method === 'PUT' && r.url === `${api}/api/invitations/1/accept`)
      .flush(invitation(1, { status: 'ACCEPTED', applicationId: 70 }));
    fixture.detectChanges();
    expect(success).toHaveBeenCalledWith('INVITATIONS.ACCEPTED_TOAST', { title: 'Site vitrine' });
    expect(el.querySelector('[data-accept]')).toBeNull();
    expect(el.querySelector('app-write-button')).not.toBeNull();
  });

  it('declines', () => {
    const { fixture, http, el } = render([invitation(1)]);
    (el.querySelector('[data-decline]') as HTMLButtonElement).click();
    http.expectOne(`${api}/api/invitations/1/decline`).flush(invitation(1, { status: 'DECLINED' }));
    fixture.detectChanges();
    expect(el.querySelector('.invitation')?.getAttribute('data-status')).toBe('DECLINED');
    expect(el.querySelector('[data-decline]')).toBeNull();
  });

  it('cannot answer once the project is closed', () => {
    const { el } = render([invitation(1, { projectStatus: ProjectStatus.IN_PROGRESS })]);
    expect(el.querySelector('[data-accept]')).toBeNull();
    expect(el.textContent).toContain('INVITATIONS.PROJECT_CLOSED');
  });

  it('says when there is none', () => {
    const { el } = render([]);
    expect(el.textContent).toContain('INVITATIONS.EMPTY');
  });
});
