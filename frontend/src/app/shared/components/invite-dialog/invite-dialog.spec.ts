import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { InviteDialogComponent, invitableProjects } from './invite-dialog';
import { NotifyService } from '../../../core/services/notify.service';
import { Project, ProjectStatus } from '../../../core/models/project.model';
import { Invitation } from '../../../core/models/invitation.model';
import { environment } from '../../../../environments/environment';

const api = environment.apiUrl;
const project = (id: number, status: ProjectStatus): Project =>
  ({ id, title: 'Projet ' + id, description: '', requiredSkills: [], budget: 1500, status });
const sent = (projectId: number) => ({ id: 1, projectId, status: 'PENDING' } as Invitation);

describe('invitableProjects', () => {
  it('offers only the open projects, those already used for this freelancer last and disabled', () => {
    const options = invitableProjects(
      [project(1, ProjectStatus.OPEN), project(2, ProjectStatus.IN_PROGRESS), project(3, ProjectStatus.OPEN), project(4, ProjectStatus.CLOSED)],
      [sent(1)]);
    expect(options.map(o => [o.project.id, o.invited])).toEqual([[3, false], [1, true]]);
  });
});

describe('InviteDialogComponent', () => {
  function open() {
    const close = vi.fn();
    const success = vi.fn();
    TestBed.configureTestingModule({
      imports: [InviteDialogComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideTranslateService(),
        { provide: MAT_DIALOG_DATA, useValue: { freelancerId: 31, freelancerName: 'Yasmine' } },
        { provide: MatDialogRef, useValue: { close } },
        { provide: NotifyService, useValue: { success, next: success } }]
    });
    const fixture = TestBed.createComponent(InviteDialogComponent);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${api}/api/projects/my`).flush([project(1, ProjectStatus.OPEN), project(3, ProjectStatus.OPEN)]);
    http.expectOne(`${api}/api/invitations/sent?freelancerId=31`).flush([sent(1)]);
    fixture.detectChanges();
    return { fixture, http, close, success, el: fixture.nativeElement as HTMLElement };
  }

  it('invites to the chosen project, with no message when it is left empty', () => {
    const { fixture, http, close, success, el } = open();
    const radios = Array.from(el.querySelectorAll<HTMLInputElement>('input[type=radio]'));
    expect(radios.map(r => r.disabled)).toEqual([false, true]); // project 3, then project 1 already invited
    expect(fixture.componentInstance.projectId()).toBe(3);
    fixture.componentInstance.message = '   ';

    (Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('INVITATIONS.SEND')) as HTMLButtonElement).click();
    const req = http.expectOne(`${api}/api/invitations`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ projectId: 3, freelancerId: 31, message: null });
    req.flush({ id: 9, projectId: 3, status: 'PENDING' });
    expect(success).toHaveBeenCalledWith('NEXT.DONE.INVITATION', 'NEXT.STEP.ANSWER', { name: 'Yasmine' });
    expect(close).toHaveBeenCalled();
  });

  it('keeps the message, trimmed', () => {
    const { fixture, http } = open();
    fixture.componentInstance.message = '  Votre portfolio nous plaît.  ';
    fixture.componentInstance.send();
    expect(http.expectOne(`${api}/api/invitations`).request.body.message).toBe('Votre portfolio nous plaît.');
  });
});
