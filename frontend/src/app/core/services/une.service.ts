import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Banner, BannerRequest } from '../models/social.model';

/** « À la une » for the admin: write, show or hide, and delete the banners of the home page. */
@Injectable({ providedIn: 'root' })
export class UneService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api/admin/une`;

  all(): Observable<Banner[]> {
    return this.http.get<Banner[]>(this.api);
  }

  create(request: BannerRequest): Observable<Banner> {
    return this.http.post<Banner>(this.api, request);
  }

  update(id: number, request: BannerRequest): Observable<Banner> {
    return this.http.put<Banner>(`${this.api}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}
