/** Why a freelancer fits a project (or not), translated as MATCH.REASONS.<code>. */
export type MatchReasonCode =
  | 'SKILLS'
  | 'TRADE_MATCH' | 'TRADE_OTHER'
  | 'RATE_IN_BUDGET' | 'RATE_TIGHT' | 'RATE_OVER'
  | 'AVAILABLE' | 'AVAILABLE_SOON' | 'UNAVAILABLE';

export interface MatchReason {
  code: MatchReasonCode;
  /** SKILLS: matched and total; RATE_*: rate and budget. */
  params: Record<string, number>;
  /** Speaks for the freelancer. */
  positive: boolean;
}

/** Compatibility of a freelancer with a project, from 0 to 100. */
export interface MatchScoreDto {
  freelancerId: number;
  projectId: number;
  score: number;
  reasons: MatchReason[];
}

export interface RecommendedProject {
  projectId: number;
  title: string;
  budget: number;
  requiredSkills: string[];
  tradeCode: string | null;
  deadline: string | null;
  matchScore: number;
  reasons: MatchReason[];
}

export interface RecommendedFreelancer {
  freelancerId: number;
  name: string;
  skills: string[];
  dailyRate: number | null;
  matchScore: number;
  reasons: MatchReason[];
}
