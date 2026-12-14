/** Rich freelancer profile (task 6): types shared by the profile pages and the list. */

/** The 24 Tunisian governorates, in the order of the backend enum; labels: CITIES.<CODE>. */
export const GOVERNORATES = [
  'TUNIS', 'ARIANA', 'BEN_AROUS', 'MANOUBA',
  'NABEUL', 'ZAGHOUAN', 'BIZERTE',
  'BEJA', 'JENDOUBA', 'KEF', 'SILIANA',
  'SOUSSE', 'MONASTIR', 'MAHDIA', 'SFAX',
  'KAIROUAN', 'KASSERINE', 'SIDI_BOUZID',
  'GABES', 'MEDENINE', 'TATAOUINE',
  'GAFSA', 'TOZEUR', 'KEBILI'
] as const;
export type Governorate = (typeof GOVERNORATES)[number];

/** Labels: AVAILABILITY.<STATUS>. */
export const AVAILABILITY_STATUSES = ['AVAILABLE', 'SOON', 'UNAVAILABLE'] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export interface FreelancerProfile {
  id: number;
  name: string;
  email?: string;
  skills: string[];
  experienceYears: number;
  availability: number;
  bio: string | null;
  city: Governorate | null;
  jobTitle: string | null;
  dailyRate: number | null;
  availabilityStatus: AvailabilityStatus | null;
  githubUrl: string | null;
  behanceUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  /** Relative to the API ("/api/freelancers/5/photo?v=…"). */
  photoUrl: string | null;
  hasCv: boolean;
  ratingAverage: number | null;
  ratingCount: number | null;
  /** Set when the freelancer is a member of Khademni. */
  membership?: Membership;
}

/** Membership of Khademni: admitted by the selection, or founder (no métier nor promotion). */
export interface Membership {
  userId: number;
  memberNumber: string;
  founder: boolean;
  admittedOn: string;
  trade?: { id: number; code: string; nameFr: string; nameAr: string };
  promotion?: { id: number; name: string };
}

/** What PUT /api/freelancers/{id} accepts. */
export interface FreelancerProfileUpdate {
  name: string;
  bio: string | null;
  city: Governorate | null;
  jobTitle: string | null;
  skills: string[];
  dailyRate: number | null;
  availabilityStatus: AvailabilityStatus | null;
  githubUrl: string | null;
  behanceUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
}

export interface Realisation {
  id: number;
  freelancerId: number;
  title: string;
  description: string | null;
  link: string | null;
  imageUrl: string | null;
}

export interface RealisationInput {
  title: string;
  description: string | null;
  link: string | null;
}

/** Missing items: PROFILE_EDIT.MISSING.<ITEM>. */
export interface ProfileCompletion {
  percent: number;
  missing: string[];
}

export interface Review {
  id: number;
  contractId: number;
  score: number;
  comment: string | null;
  createdAt: string;
  companyName: string | null;
  missionTitle: string | null;
}

export interface FreelancerCard {
  id: number;
  name: string;
  jobTitle: string | null;
  city: Governorate | null;
  skills: string[];
  dailyRate: number | null;
  availabilityStatus: AvailabilityStatus | null;
  ratingAverage: number | null;
  ratingCount: number;
  photoUrl: string | null;
  /** Admitted to Khademni: can be invited to a project. */
  member: boolean;
}

export type FreelancerSort = 'rating' | 'rateAsc' | 'rateDesc';

export interface FreelancerFilters {
  jobTitle?: string | null;
  city?: Governorate | null;
  skill?: string | null;
  maxRate?: number | null;
  minRating?: number | null;
  available?: boolean;
  sort?: FreelancerSort;
  page?: number;
  size?: number;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
