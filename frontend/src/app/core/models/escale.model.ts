/** Les escales: the feed of Khademni (stories of missions, news of the port). */

export interface EscaleAuthor {
  id: number;
  name?: string;
  photoUrl?: string;
  tradeFr?: string;
  tradeAr?: string;
  jobTitle?: string;
  /** Governorate code: CITIES.<code>. */
  city?: string;
  promotion?: string;
  founder: boolean;
}

export interface Escale {
  id: number;
  /** « Khademni sur … »: the request, one sentence. */
  request: string;
  /** « La réponse »: what the member did. */
  answer: string;
  /** « Ce que j'en garde »: what they learned. */
  lesson: string;
  /** Relative to the API, with its key: usable in an img tag. */
  imageUrl?: string;
  publicEscale: boolean;
  featured: boolean;
  hidden: boolean;
  createdAt: string;
  author: EscaleAuthor;
  mine: boolean;
  inspiredByMe: boolean;
  /** Only for the author, on their own escale. */
  inspiredCount?: number;
}

export type NewsKind = 'PROMOTION' | 'METIER' | 'PARTENAIRE' | 'ARRIVEES';
export const NEWS_KINDS: NewsKind[] = ['PROMOTION', 'METIER', 'PARTENAIRE', 'ARRIVEES'];

/** Portrait of a new member, in « Arrivés au port ». */
export interface Arrival {
  userId: number;
  name: string;
  photoUrl?: string;
  tradeFr?: string;
  tradeAr?: string;
  city?: string;
}

/** « Nouvelles du port », written by the admin in both languages. */
export interface PortNews {
  id: number;
  kind: NewsKind;
  titleFr?: string;
  titleAr?: string;
  textFr?: string;
  textAr?: string;
  /** A page of the site ("/standard") or an https address. */
  link?: string;
  promotion?: string;
  createdAt: string;
  /** ARRIVEES only. */
  arrivals?: Arrival[];
}

export interface NewsRequest {
  kind: NewsKind;
  titleFr?: string | null;
  titleAr?: string | null;
  textFr?: string | null;
  textAr?: string | null;
  link?: string | null;
  promotionId?: number | null;
}

export interface FeedItem {
  type: 'ESCALE' | 'NEWS';
  escale?: Escale;
  news?: PortNews;
}

export interface FeedPage {
  featured?: Escale;
  items: FeedItem[];
  /** Ask for the previous escales with this cursor; absent at the end. */
  nextBefore?: number;
}

export interface EscaleDraft {
  request: string;
  answer: string;
  lesson: string;
  publicEscale: boolean;
}

/** Same bounds as the API (EscaleTexts). */
export const ESCALE_LIMITS = {
  request: { min: 10, max: 200 },
  answer: { min: 30, max: 2000 },
  lesson: { min: 15, max: 1200 }
} as const;
