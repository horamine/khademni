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
}

export interface OfferRequest {
  title: string;
  tradeId: number;
  priceFrom: number;
}

export const POST_MAX_LENGTH = 2000;
export const COMMENT_MAX_LENGTH = 1000;
