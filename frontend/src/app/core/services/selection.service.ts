import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { HANDLED_STATUSES } from '../interceptors/error.interceptor';
import { Observable, catchError, map, of, shareReplay, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Membership } from '../models/profile.model';
import {
  Criterion, CriterionRequest, Decision, Dossier, DossierStatus, Person, Promotion, PromotionRequest,
  ReferralCode, ReviewRequest, Sponsorship, Standard, Trade, TradeRequest
} from '../models/selection.model';

/** Requests whose errors the caller shows itself (no toast). */
const handled = (...statuses: number[]) => ({ context: new HttpContext().set(HANDLED_STATUSES, statuses) });

/** The selection API of user-service (/api/selection). */
@Injectable({ providedIn: 'root' })
export class SelectionService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;
  private readonly url = `${environment.apiUrl}/api/selection`;

  /**
   * Membership of the signed-in freelancer: undefined while unknown, null when not a member.
   * Loaded by {@link loadMyMembership}; the navigation and the "Rejoindre Khademni" buttons read it.
   */
  readonly myMembership = signal<Membership | null | undefined>(undefined);
  private membershipRequest: { userId: number; request: Observable<Membership | null> } | null = null;

  /** Absolute URL of a path sent by the API ("/api/selection/dossiers/3/proofs/7/file"). */
  absolute(path: string): string {
    return `${this.api}${path}`;
  }

  // ---- métiers and standards (public) ----

  trades(): Observable<Trade[]> {
    return this.http.get<Trade[]>(`${this.url}/trades`);
  }

  standard(tradeId: number): Observable<Standard> {
    return this.http.get<Standard>(`${this.url}/trades/${tradeId}/standard`);
  }

  createTrade(request: TradeRequest): Observable<Trade> {
    return this.http.post<Trade>(`${this.url}/trades`, request);
  }

  updateTrade(id: number, request: TradeRequest): Observable<Trade> {
    return this.http.put<Trade>(`${this.url}/trades/${id}`, request);
  }

  addCriterion(tradeId: number, request: CriterionRequest): Observable<Criterion> {
    return this.http.post<Criterion>(`${this.url}/trades/${tradeId}/criteria`, request);
  }

  updateCriterion(tradeId: number, id: number, request: CriterionRequest): Observable<Criterion> {
    return this.http.put<Criterion>(`${this.url}/trades/${tradeId}/criteria/${id}`, request);
  }

  deleteCriterion(tradeId: number, id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/trades/${tradeId}/criteria/${id}`);
  }

  // ---- promotions ----

  promotions(): Observable<Promotion[]> {
    return this.http.get<Promotion[]>(`${this.url}/promotions`);
  }

  /** The promotion open today, or null when there is none. */
  currentPromotion(): Observable<Promotion | null> {
    return this.http.get<Promotion>(`${this.url}/promotions/current`, handled(404)).pipe(
      catchError((e: HttpErrorResponse) => (e.status === 404 ? of(null) : throwError(() => e)))
    );
  }

  createPromotion(request: PromotionRequest): Observable<Promotion> {
    return this.http.post<Promotion>(`${this.url}/promotions`, request);
  }

  updatePromotion(id: number, request: PromotionRequest): Observable<Promotion> {
    return this.http.put<Promotion>(`${this.url}/promotions/${id}`, request);
  }

  // ---- dossiers ----

  myDossiers(): Observable<Dossier[]> {
    return this.http.get<Dossier[]>(`${this.url}/dossiers/mine`);
  }

  dossier(id: number): Observable<Dossier> {
    return this.http.get<Dossier>(`${this.url}/dossiers/${id}`);
  }

  createDossier(tradeId: number): Observable<Dossier> {
    return this.http.post<Dossier>(`${this.url}/dossiers`, { tradeId });
  }

  deleteDraft(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/dossiers/${id}`);
  }

  putProof(id: number, criterionId: number, value: string): Observable<Dossier> {
    return this.http.put<Dossier>(`${this.url}/dossiers/${id}/proofs/${criterionId}`, { value });
  }

  uploadProof(id: number, criterionId: number, file: File): Observable<Dossier> {
    const data = new FormData();
    data.append('file', file, file.name);
    return this.http.post<Dossier>(`${this.url}/dossiers/${id}/proofs/${criterionId}/file`, data);
  }

  deleteProof(id: number, criterionId: number): Observable<Dossier> {
    return this.http.delete<Dossier>(`${this.url}/dossiers/${id}/proofs/${criterionId}`);
  }

  /** The file of a proof needs the token: fetched as a blob. */
  proofFile(fileUrl: string): Observable<Blob> {
    return this.http.get(this.absolute(fileUrl), { responseType: 'blob' });
  }

  submit(id: number): Observable<Dossier> {
    return this.http.post<Dossier>(`${this.url}/dossiers/${id}/submit`, {});
  }

  /** Admin: every dossier, optionally by status and promotion. */
  searchDossiers(status?: DossierStatus | null, promotionId?: number | null): Observable<Dossier[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (promotionId) params = params.set('promotionId', promotionId);
    return this.http.get<Dossier[]>(`${this.url}/dossiers`, { params });
  }

  // ---- examination and decision ----

  eligibleExaminers(id: number): Observable<Person[]> {
    return this.http.get<Person[]>(`${this.url}/dossiers/${id}/eligible-examiners`);
  }

  assignExaminers(id: number, examinerIds: number[]): Observable<Dossier> {
    return this.http.put<Dossier>(`${this.url}/dossiers/${id}/examiners`, { examinerIds });
  }

  myExaminations(): Observable<Dossier[]> {
    return this.http.get<Dossier[]>(`${this.url}/examinations/mine`);
  }

  review(id: number, request: ReviewRequest): Observable<Dossier> {
    return this.http.put<Dossier>(`${this.url}/dossiers/${id}/review`, request);
  }

  decide(id: number, decision: Decision, comment: string | null): Observable<Dossier> {
    return this.http.put<Dossier>(`${this.url}/dossiers/${id}/decision`, { decision, comment });
  }

  // ---- membership and referral ----

  /** Membership of a freelancer, or null when they are not a member. */
  membership(userId: number): Observable<Membership | null> {
    return this.http.get<Membership>(`${this.url}/members/${userId}`, handled(404)).pipe(
      catchError((e: HttpErrorResponse) => (e.status === 404 ? of(null) : throwError(() => e)))
    );
  }

  /**
   * Membership of the signed-in freelancer, fetched once per account and kept in
   * {@link myMembership}. Errors other than 404 count as "unknown" (undefined).
   */
  loadMyMembership(userId: number, refresh = false): Observable<Membership | null> {
    if (!refresh && this.membershipRequest?.userId === userId) return this.membershipRequest.request;
    const request = this.membership(userId).pipe(
      tap(m => this.myMembership.set(m)),
      catchError(() => {
        this.membershipRequest = null;
        return of(null);
      }),
      shareReplay(1)
    );
    this.membershipRequest = { userId, request };
    return request;
  }

  /** Forgets the membership of the previous account (sign-out). */
  clearMyMembership(): void {
    this.membershipRequest = null;
    this.myMembership.set(undefined);
  }

  myReferralCodes(): Observable<ReferralCode[]> {
    return this.http.get<ReferralCode[]>(`${this.url}/referral-codes/mine`);
  }

  redeem(code: string): Observable<Sponsorship> {
    return this.http.post<Sponsorship>(`${this.url}/referral-codes/redeem`, { code: code.trim().toUpperCase() },
      handled(400, 404, 409));
  }

  mySponsorship(): Observable<Sponsorship> {
    return this.http.get<Sponsorship>(`${this.url}/sponsorship/mine`, handled(400, 403, 404)).pipe(
      catchError(() => of({ sponsored: false }))
    );
  }

  /** True when the signed-in freelancer is a member (admitted or founder). */
  isMember(userId: number): Observable<boolean> {
    return this.loadMyMembership(userId).pipe(map(m => !!m));
  }
}
