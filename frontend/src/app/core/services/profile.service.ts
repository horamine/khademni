import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { HANDLED_STATUSES } from '../interceptors/error.interceptor';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FreelancerCard, FreelancerFilters, FreelancerProfile, FreelancerProfileUpdate, PageResponse,
  ProfileCompletion, Realisation, RealisationInput, Review
} from '../models/profile.model';

/** Freelancer profiles: profile, files, realisations, reviews and the list for companies. */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  /** Absolute URL of a file path sent by the API ("/api/freelancers/5/photo?v=…"). */
  fileUrl(path: string | null | undefined): string | null {
    return path ? `${this.api}${path}` : null;
  }

  /**
   * The profile; `quietNotFound` lets the page answer a 404 itself (no toast): an unknown
   * profile, or one not public yet (PROFILE_NOT_PUBLIC, under 80 % and read without an account).
   */
  get(id: number, quietNotFound = false): Observable<FreelancerProfile> {
    const context = quietNotFound ? new HttpContext().set(HANDLED_STATUSES, [404]) : undefined;
    return this.http.get<FreelancerProfile>(`${this.api}/api/freelancers/${id}`, { context });
  }

  update(id: number, profile: FreelancerProfileUpdate): Observable<FreelancerProfile> {
    return this.http.put<FreelancerProfile>(`${this.api}/api/freelancers/${id}`, profile);
  }

  completion(id: number): Observable<ProfileCompletion> {
    return this.http.get<ProfileCompletion>(`${this.api}/api/freelancers/${id}/completion`);
  }

  search(filters: FreelancerFilters): Observable<PageResponse<FreelancerCard>> {
    return this.http.get<PageResponse<FreelancerCard>>(`${this.api}/api/freelancers/search`,
      { params: searchParams(filters) });
  }

  // ---- files ----

  uploadPhoto(id: number, file: File): Observable<FreelancerProfile> {
    return this.http.post<FreelancerProfile>(`${this.api}/api/freelancers/${id}/photo`, formData(file));
  }

  deletePhoto(id: number): Observable<FreelancerProfile> {
    return this.http.delete<FreelancerProfile>(`${this.api}/api/freelancers/${id}/photo`);
  }

  uploadCv(id: number, file: File): Observable<FreelancerProfile> {
    return this.http.post<FreelancerProfile>(`${this.api}/api/freelancers/${id}/cv`, formData(file));
  }

  deleteCv(id: number): Observable<FreelancerProfile> {
    return this.http.delete<FreelancerProfile>(`${this.api}/api/freelancers/${id}/cv`);
  }

  /** The CV needs the token, so it is fetched as a blob rather than opened as a link. */
  downloadCv(id: number): Observable<Blob> {
    return this.http.get(`${this.api}/api/freelancers/${id}/cv`, { responseType: 'blob' });
  }

  // ---- realisations ----

  realisations(id: number): Observable<Realisation[]> {
    return this.http.get<Realisation[]>(`${this.api}/api/freelancers/${id}/realisations`);
  }

  addRealisation(id: number, input: RealisationInput): Observable<Realisation> {
    return this.http.post<Realisation>(`${this.api}/api/freelancers/${id}/realisations`, input);
  }

  updateRealisation(id: number, realisationId: number, input: RealisationInput): Observable<Realisation> {
    return this.http.put<Realisation>(`${this.api}/api/freelancers/${id}/realisations/${realisationId}`, input);
  }

  deleteRealisation(id: number, realisationId: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/freelancers/${id}/realisations/${realisationId}`);
  }


  /** Adds a screenshot to a realisation (the first one becomes the main image). */
  addCapture(id: number, realisationId: number, file: File): Observable<Realisation> {
    return this.http.post<Realisation>(
      `${this.api}/api/freelancers/${id}/realisations/${realisationId}/captures`, formData(file));
  }

  deleteCapture(id: number, realisationId: number, index: number): Observable<Realisation> {
    return this.http.delete<Realisation>(
      `${this.api}/api/freelancers/${id}/realisations/${realisationId}/captures/${index}`);
  }

  // ---- reviews (project-service) ----

  reviews(id: number): Observable<Review[]> {
    return this.http.get<Review[]>(`${this.api}/api/ratings/freelancer/${id}`);
  }
}

/** Only the filters that are set end up in the URL. */
export function searchParams(filters: FreelancerFilters): HttpParams {
  let params = new HttpParams();
  const set = (key: string, value: unknown) => {
    if (value === null || value === undefined || value === false) return;
    const text = String(value).trim();
    if (text !== '') params = params.set(key, text);
  };
  set('jobTitle', filters.jobTitle);
  set('city', filters.city);
  set('skill', filters.skill);
  set('maxRate', filters.maxRate);
  set('minRating', filters.minRating);
  set('available', filters.available);
  set('sort', filters.sort);
  set('page', filters.page);
  set('size', filters.size);
  return params;
}

function formData(file: File): FormData {
  const data = new FormData();
  data.append('file', file, file.name);
  return data;
}
