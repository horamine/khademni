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

export interface FeedItem {
  type: 'ESCALE' | 'NEWS';
  escale?: Escale;
  news?: unknown;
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
