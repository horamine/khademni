import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Invitation } from '../models/invitation.model';

@Injectable({ providedIn: 'root' })
export class InvitationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/api/invitations`;

  /** The company invites a member to one of its open projects (message optional). */
  invite(projectId: number, freelancerId: number, message: string | null): Observable<Invitation> {
    return this.http.post<Invitation>(this.url, { projectId, freelancerId, message });
  }

  /** What the current company already sent to this freelancer. */
  sentTo(freelancerId: number): Observable<Invitation[]> {
    return this.http.get<Invitation[]>(`${this.url}/sent`, { params: { freelancerId } });
  }

  /** Every invitation the current company sent, newest first. */
  sentByMe(): Observable<Invitation[]> {
    return this.http.get<Invitation[]>(`${this.url}/sent`);
  }

  /** The invitations of the current freelancer, newest first. */
  mine(): Observable<Invitation[]> {
    return this.http.get<Invitation[]>(`${this.url}/mine`);
  }

  accept(id: number): Observable<Invitation> {
    return this.http.put<Invitation>(`${this.url}/${id}/accept`, {});
  }

  decline(id: number): Observable<Invitation> {
    return this.http.put<Invitation>(`${this.url}/${id}/decline`, {});
  }
}
