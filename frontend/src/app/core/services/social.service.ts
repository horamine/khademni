import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Author, Banner, FeedComment, FeedPage, FeedPost, Offer, OfferRequest, Story } from '../models/social.model';

/** Feed, follows and offers of the members (user-service). Reading needs no account. */
@Injectable({ providedIn: 'root' })
export class SocialService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  /** following: only the people the reader follows (the « Abonnements » tab). */
  feed(before?: number | null, size = 10, following = false): Observable<FeedPage> {
    let params = new HttpParams().set('size', size);
    if (before) params = params.set('before', before);
    if (following) params = params.set('following', true);
    return this.http.get<FeedPage>(`${this.api}/api/feed`, { params });
  }

  publish(content: string): Observable<FeedPost> {
    return this.http.post<FeedPost>(`${this.api}/api/feed`, { content });
  }

  deletePost(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/feed/${id}`);
  }

  setLiked(id: number, liked: boolean): Observable<boolean> {
    const url = `${this.api}/api/feed/${id}/like`;
    const call = liked ? this.http.put<{ liked: boolean }>(url, {}) : this.http.delete<{ liked: boolean }>(url);
    return call.pipe(map(r => r.liked));
  }

  comments(id: number): Observable<FeedComment[]> {
    return this.http.get<FeedComment[]>(`${this.api}/api/feed/${id}/comments`);
  }

  comment(id: number, content: string): Observable<FeedComment> {
    return this.http.post<FeedComment>(`${this.api}/api/feed/${id}/comments`, { content });
  }

  deleteComment(postId: number, commentId: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/feed/${postId}/comments/${commentId}`);
  }

  report(id: number): Observable<void> {
    return this.http.post<void>(`${this.api}/api/feed/${id}/report`, {});
  }

  setFollowing(userId: number, following: boolean): Observable<boolean> {
    const url = `${this.api}/api/follows/${userId}`;
    const call = following ? this.http.put<{ following: boolean }>(url, {}) : this.http.delete<{ following: boolean }>(url);
    return call.pipe(map(r => r.following));
  }

  suggestions(size = 3): Observable<Author[]> {
    return this.http.get<Author[]>(`${this.api}/api/follows/suggestions`, { params: { size } });
  }

  offers(trade?: string | null, q?: string | null, size = 8): Observable<Offer[]> {
    let params = new HttpParams().set('size', size);
    if (trade) params = params.set('trade', trade);
    if (q?.trim()) params = params.set('q', q.trim());
    return this.http.get<Offer[]>(`${this.api}/api/offers`, { params });
  }

  myOffers(): Observable<Offer[]> {
    return this.http.get<Offer[]>(`${this.api}/api/offers/mine`);
  }

  createOffer(request: OfferRequest): Observable<Offer> {
    return this.http.post<Offer>(`${this.api}/api/offers`, request);
  }

  deleteOffer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/offers/${id}`);
  }

  /** The heart of an offer card: kept (true) or let go (false). */
  saveOffer(id: number, saved: boolean): Observable<{ saved: boolean }> {
    const url = `${this.api}/api/offers/${id}/save`;
    return saved ? this.http.put<{ saved: boolean }>(url, {}) : this.http.delete<{ saved: boolean }>(url);
  }

  savedOffers(): Observable<Offer[]> {
    return this.http.get<Offer[]>(`${this.api}/api/offers/saved`);
  }

  /** Who used Khademni in the last 24 hours, the people followed first. */
  stories(): Observable<Story[]> {
    return this.http.get<Story[]>(`${this.api}/api/feed/stories`);
  }

  /** The banners of « À la une », in the admin's order. */
  une(): Observable<Banner[]> {
    return this.http.get<Banner[]>(`${this.api}/api/feed/une`);
  }
}
