import { Role } from './user.model';
import { TradeRef } from './selection.model';

/** Who wrote a publication, a comment or an offer. */
export interface Author {
  id: number;
  name: string;
  role: Role;
  /** Métier of a freelancer, company name of a client. */
  headline?: string | null;
  city?: string | null;
  photoUrl?: string | null;
  /** Date of admission (absent when not a member). */
  memberSince?: string | null;
  founder: boolean;
}

export interface FeedComment {
  id: number;
  author: Author;
  content: string;
  createdAt: string;
  mine: boolean;
}

/** A publication. No figure on purpose: no count of likes, comments nor followers. */
export interface FeedPost {
  id: number;
  author: Author;
  content: string;
  createdAt: string;
  liked: boolean;
  following: boolean;
  mine: boolean;
  comments: FeedComment[];
  moreComments: boolean;
}

export interface FeedPage {
  items: FeedPost[];
  hasMore: boolean;
}

export type OfferLevel = 'FOUNDER' | 'CONFIRMED' | 'MEMBER';

export interface Offer {
  id: number;
  title: string;
  priceFrom: number;
  trade?: TradeRef | null;
  freelancer: Author;
  level: OfferLevel;
  ratingAverage?: number | null;
  ratingCount: number;
  imageUrl?: string | null;
  createdAt: string;
  mine: boolean;
  /** Kept by the reader (the heart); never counted. */
  saved: boolean;
}

export interface OfferRequest {
  title: string;
  tradeId: number;
  priceFrom: number;
}

/** A round of the stories: someone who used Khademni in the last 24 hours. */
export interface Story {
  author: Author;
  activeAt: string;
  /** Followed by the reader (shown first). */
  following: boolean;
}

/** Colour of a banner of « À la une »: night, cobalt or sand. */
export type BannerTone = 'NUIT' | 'COBALT' | 'SABLE';

/** A banner of « À la une », chosen by the admin; an Arabic text is null when left empty. */
export interface Banner {
  id: number;
  tone: BannerTone;
  kickerFr: string;
  kickerAr: string | null;
  titleFr: string;
  titleAr: string | null;
  textFr: string;
  textAr: string | null;
  ctaFr: string;
  ctaAr: string | null;
  /** A path of Khademni (« /missions/12 »). */
  link: string;
  position: number;
  active: boolean;
}

export type BannerRequest = Omit<Banner, 'id'>;

export const BANNERS_MAX_ACTIVE = 5;

export const POST_MAX_LENGTH = 2000;
export const COMMENT_MAX_LENGTH = 1000;
