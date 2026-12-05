import type { DUEL_CATEGORIES, ReasonChipKey } from './config';

/**
 * Shared API and domain contracts for jammie duel (PRD sections 6 & 7).
 * Consumed by feat/core, feat/voter, feat/maker, and feat/api.
 */

export type DuelCategory = (typeof DUEL_CATEGORIES)[number];
export type DuelChoice = 'a' | 'b' | 'c';
export type ReasonChip = ReasonChipKey;
export type ReasonStatus = 'approved' | 'rejected' | 'flagged';

export interface DuelRecord {
  id: string;
  slug: string;
  admin_token: string;
  category: DuelCategory;
  option_a: string;
  option_b: string;
  option_c: string | null;
  vote_count: number;
  ai_summary: AiSummary | null;
  ai_summary_at: string | null;
  created_at: string;
}

export interface GuestRecord {
  id: string;
  nickname: string;
  code: string;
  points: number;
  referred_by: string | null;
  created_at: string;
}

export interface VoteRecord {
  id: string;
  duel_id: string;
  guest_id: string;
  choice: DuelChoice;
  chip: ReasonChip;
  reason: string;
  reason_status: ReasonStatus;
  referral_code_used: string | null;
  created_at: string;
}

export interface RewriteRecord {
  id: string;
  duel_id: string;
  guest_id: string;
  text: string;
  status: ReasonStatus;
  adopted: boolean;
  hidden?: boolean;
  created_at: string;
}

export interface PointsLedgerRecord {
  id: string;
  guest_id: string;
  delta: number;
  reason: string;
  ref_id: string | null;
  available_at?: string;
  created_at: string;
}

// --- API Request / Response Shapes ---

/** POST /api/duels */
export interface CreateDuelRequest {
  category: DuelCategory;
  optionA: string;
  optionB: string;
  optionC?: string | null;
}

export interface CreateDuelResponse {
  slug: string;
  adminToken: string;
  publicUrl: string;
  resultsUrl: string;
}

/** GET /api/duels/[slug] — public duel data only (no vote breakdown or adminToken) */
export interface PublicDuelResponse {
  slug: string;
  category: DuelCategory;
  optionA: string;
  optionB: string;
  optionC: string | null;
  voteCount: number;
}

/** POST /api/votes */
export interface SubmitVoteRequest {
  slug: string;
  guestId: string;
  choice: DuelChoice;
  chip: ReasonChip;
  reason: string;
  refCode?: string | null;
  rewrite?: string | null;
}

export interface VoteResultResponse {
  voteId: string;
  slug: string;
  choice: DuelChoice;
  chip: ReasonChip;
  tasteType: string;
  rarityText: string; // e.g. "1 in 9" or "first of your kind here"
  rarityDenominator: number;
  crowdAgreed: boolean | null; // null when duel has fewer than 3 votes
  pointsEarned: number;
  totalPoints: number;
  reasonStatus: ReasonStatus;
  shareUrl: string;
  cardImageUrl: string;
}

/** AI Summary JSON schema (PRD section 5.4 & 8) */
export interface AiSummaryTheme {
  label: string;
  count: number;
}

export interface AiPerOptionReason {
  option: DuelChoice;
  top_reason: string;
}

export interface AiSummary {
  top_reason: string;
  themes: AiSummaryTheme[];
  per_option: AiPerOptionReason[];
  suggestion: string;
  source?: 'gemini' | 'keyword_fallback';
}

export interface ChoiceBreakdown {
  choice: DuelChoice;
  label: string;
  votes: number;
  percent: number;
}

export interface MakerRewriteItem {
  id: string;
  nickname: string;
  text: string;
  adopted: boolean;
  hidden: boolean;
  createdAt: string;
}

/** GET /api/results/[adminToken] */
export interface DuelResultsResponse {
  slug: string;
  category: DuelCategory;
  optionA: string;
  optionB: string;
  optionC: string | null;
  totalVotes: number;
  approvedReasonCount: number;
  isTie: boolean;
  breakdown: ChoiceBreakdown[];
  chipCounts: Partial<Record<ReasonChip, number>>;
  summaryReady: boolean;
  aiSummary: AiSummary | null;
  aiSummaryAt: string | null;
  rewrites: MakerRewriteItem[];
}

/** POST /api/rewrites (P1) */
export interface CreateRewriteRequest {
  slug: string;
  guestId: string;
  text: string;
}

/** POST /api/adopt (P1) */
export interface AdoptRewriteRequest {
  adminToken: string;
  rewriteId: string;
  action?: 'adopt' | 'hide' | 'report';
}

/** GET /api/leaderboard/[slug] (P1) */
export interface LeaderboardEntry {
  rank: number;
  nickname: string;
  points: number;
}

export interface LeaderboardResponse {
  slug: string;
  window: 'weekly';
  entries: LeaderboardEntry[];
}

export interface ApiErrorResponse {
  error: string;
  code?:
    | 'INVALID_INPUT'
    | 'MODERATION_REJECTED'
    | 'WORD_COUNT_INVALID'
    | 'DUPLICATE_VOTE'
    | 'RATE_LIMITED'
    | 'NOT_FOUND'
    | 'SERVER_ERROR';
}

// --- Image Route Data Shapes ---

export interface ShareCardPayload {
  voteId: string;
  slug: string;
  chip: ReasonChip;
  tasteType: string;
  rarityText: string;
  points: number;
  crowdAgreed: boolean | null;
  shortLink: string;
}

export interface OgDuelPayload {
  slug: string;
  category: string;
  voteCount: number;
  hasThirdOption: boolean;
}
