import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminStats, StatsPeriod } from '../models/admin-stats.model';

/** The live admin dashboard: GET /api/admin/stats, admins only. */
@Injectable({ providedIn: 'root' })
export class AdminStatsService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  stats(periode: StatsPeriod): Observable<AdminStats> {
    return this.http.get<AdminStats>(`${this.api}/api/admin/stats`, { params: { periode } });
  }

  /** « Garder »: the reports of a publication are cleared, it stays in the feed. */
  keepReportedPost(postId: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/admin/reported-posts/${postId}`);
  }
}
