import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Escale, EscaleDraft, FeedPage, NewsRequest, PortNews } from '../models/escale.model';
import { PhareStage } from '../../features/escales/phare/phare';

/** The escales API of user-service (/api/escales). */
@Injectable({ providedIn: 'root' })
export class EscaleService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;
  private readonly url = `${environment.apiUrl}/api/escales`;

  /** Absolute URL of an image path sent by the API. */
  fileUrl(path: string | null | undefined): string | null {
    return path ? `${this.api}${path}` : null;
  }

  feed(before?: number | null): Observable<FeedPage> {
    let params = new HttpParams();
    if (before) params = params.set('before', before);
    return this.http.get<FeedPage>(`${this.url}/feed`, { params });
  }

  /** Stage of the journey of the signed-in user, for the word of the lighthouse (none for an admin). */
  phare(): Observable<{ stage?: PhareStage }> {
    return this.http.get<{ stage?: PhareStage }>(`${this.url}/phare`);
  }

  create(draft: EscaleDraft, image: File): Observable<Escale> {
    return this.http.post<Escale>(this.url, this.form(draft, image));
  }

  update(id: number, draft: EscaleDraft, image: File | null): Observable<Escale> {
    return this.http.put<Escale>(`${this.url}/${id}`, this.form(draft, image));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /** « Ça m'inspire », or taking it back. */
  inspire(id: number, inspired: boolean): Observable<Escale> {
    const url = `${this.url}/${id}/inspiration`;
    return inspired ? this.http.put<Escale>(url, {}) : this.http.delete<Escale>(url);
  }

  /** Admin: hide an escale or show it again. */
  hide(id: number, value: boolean): Observable<Escale> {
    return this.http.put<Escale>(`${this.url}/${id}/hidden`, { value });
  }

  /** Admin: put an escale « à la une » (one at a time) or take it off. */
  feature(id: number, value: boolean): Observable<Escale> {
    return this.http.put<Escale>(`${this.url}/${id}/featured`, { value });
  }

  // ---- news of the port (admin) ----

  news(): Observable<PortNews[]> {
    return this.http.get<PortNews[]>(`${this.url}/news`);
  }

  createNews(request: NewsRequest): Observable<PortNews> {
    return this.http.post<PortNews>(`${this.url}/news`, request);
  }

  deleteNews(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/news/${id}`);
  }

  private form(draft: EscaleDraft, image: File | null): FormData {
    const data = new FormData();
    data.append('request', draft.request);
    data.append('answer', draft.answer);
    data.append('lesson', draft.lesson);
    data.append('publicEscale', String(draft.publicEscale));
    if (image) data.append('file', image, image.name);
    return data;
  }
}
