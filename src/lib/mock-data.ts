import { TASTE_BY_CHIP, buildDuelShareUrl } from './config';
import type {
  DuelResultsResponse,
  PublicDuelResponse,
  VoteResultResponse,
} from './contracts';

/**
 * Typed mock fixtures for feat/voter (Shourya) and feat/maker (Shambhavi)
 * to build UI screens before feat/api (Sujay) wires Supabase + Gemini.
 */

export const MOCK_PUBLIC_DUEL: PublicDuelResponse = {
  slug: 'demo',
  category: 'food & drink',
  optionA: 'roasted in small batches, shipped before it loses its crunch.',
  optionB: 'skip the shelf snack. open a bag made this morning.',
  optionC: null,
  voteCount: 9,
};

export const MOCK_VOTE_RESULT: VoteResultResponse = {
  voteId: 'demo',
  slug: 'demo',
  choice: 'b',
  chip: 'bolder',
  tasteType: TASTE_BY_CHIP.bolder.tasteType,
  rarityText: '1 in 9',
  rarityDenominator: 9,
  crowdAgreed: true,
  pointsEarned: 2,
  totalPoints: 2,
  reasonStatus: 'approved',
  shareUrl: buildDuelShareUrl({ slug: 'demo' }),
  cardImageUrl: '/api/card/demo?chip=bolder&slug=demo',
};

export const MOCK_DUEL_RESULTS: DuelResultsResponse = {
  slug: 'demo',
  category: 'food & drink',
  optionA: MOCK_PUBLIC_DUEL.optionA,
  optionB: MOCK_PUBLIC_DUEL.optionB,
  optionC: null,
  totalVotes: 9,
  approvedReasonCount: 7,
  isTie: false,
  breakdown: [
    { choice: 'a', label: MOCK_PUBLIC_DUEL.optionA, votes: 3, percent: 33 },
    { choice: 'b', label: MOCK_PUBLIC_DUEL.optionB, votes: 6, percent: 67 },
  ],
  chipCounts: {
    bolder: 4,
    clearer: 3,
    fresher: 2,
  },
  summaryReady: true,
  aiSummary: {
    top_reason: 'voters preferred the morning-fresh urgency over process details.',
    themes: [
      { label: 'freshness hook', count: 4 },
      { label: 'clear contrast', count: 3 },
      { label: 'punchy rhythm', count: 2 },
    ],
    per_option: [
      { option: 'a', top_reason: 'small-batch roasting feels careful and artisan.' },
      { option: 'b', top_reason: 'contrasting the aisle snack creates instant urgency.' },
    ],
    suggestion: 'roasted this morning in small batches — skip the shelf and taste the crunch.',
    source: 'keyword_fallback',
  },
  aiSummaryAt: new Date().toISOString(),
  rewrites: [],
};
