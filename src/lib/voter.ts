import {
  DUEL_LIMITS,
  POINTS_RULES,
  TASTE_BY_CHIP,
  buildDuelShareUrl,
  type ReasonChipKey,
} from './config';
import type { DuelChoice, VoteResultResponse } from './contracts';

/**
 * Count words by splitting on whitespace (PRD section 5.2).
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Client-side guard matching PRD section 5.2 before hitting POST /api/votes.
 */
export function validateReasonClient(text: string): {
  ok: boolean;
  wordCount: number;
  error: string | null;
} {
  const wordCount = countWords(text);
  const trimmed = text.trim();

  if (wordCount < DUEL_LIMITS.MIN_REASON_WORDS) {
    const left = DUEL_LIMITS.MIN_REASON_WORDS - wordCount;
    return {
      ok: false,
      wordCount,
      error: `add ${left} more ${left === 1 ? 'word' : 'words'} (${DUEL_LIMITS.MIN_REASON_WORDS} to ${DUEL_LIMITS.MAX_REASON_WORDS} words).`,
    };
  }

  if (wordCount > DUEL_LIMITS.MAX_REASON_WORDS) {
    const over = wordCount - DUEL_LIMITS.MAX_REASON_WORDS;
    return {
      ok: false,
      wordCount,
      error: `trim ${over} ${over === 1 ? 'word' : 'words'} (${DUEL_LIMITS.MAX_REASON_WORDS} words max).`,
    };
  }

  if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|in|io|co|net|org)\b)/i.test(trimmed)) {
    return {
      ok: false,
      wordCount,
      error: 'please remove links from your reason.',
    };
  }

  if (/\b\d{7,}\b/.test(trimmed.replace(/[\s()-]/g, ''))) {
    return {
      ok: false,
      wordCount,
      error: 'please remove phone numbers from your reason.',
    };
  }

  const words = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
  for (let i = 2; i < words.length; i++) {
    if (words[i] === words[i - 1] && words[i] === words[i - 2]) {
      return {
        ok: false,
        wordCount,
        error: 'avoid repeating the same word in a row.',
      };
    }
  }

  if (/(.)\1{5,}/.test(trimmed)) {
    return {
      ok: false,
      wordCount,
      error: 'looks like repeated characters — write a real quick thought.',
    };
  }

  return { ok: true, wordCount, error: null };
}

/**
 * Create or read anonymous guest ID and referral code in localStorage (PRD section 5.7).
 */
export function getOrCreateGuest(): { guestId: string; referralCode: string } {
  if (typeof window === 'undefined') {
    return { guestId: '', referralCode: '' };
  }

  const GUEST_KEY = 'jammie_duel_guest_id';
  const REF_KEY = 'jammie_duel_ref_code';

  let guestId = window.localStorage.getItem(GUEST_KEY);
  if (!guestId) {
    guestId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(GUEST_KEY, guestId);
  }

  let referralCode = window.localStorage.getItem(REF_KEY);
  if (!referralCode) {
    referralCode = Math.random().toString(36).slice(2, 8);
    window.localStorage.setItem(REF_KEY, referralCode);
  }

  return { guestId, referralCode };
}

/**
 * Local fallback result used only when /api/votes is not wired yet.
 */
export function buildMockVoteResult(params: {
  slug: string;
  choice: DuelChoice;
  chip: ReasonChipKey;
  referralCode?: string;
  origin?: string;
}): VoteResultResponse {
  const taste = TASTE_BY_CHIP[params.chip];
  const pointsEarned = POINTS_RULES.VOTE;
  let totalPoints = pointsEarned;

  if (typeof window !== 'undefined') {
    const key = 'jammie_duel_points';
    const prev = Number(window.localStorage.getItem(key) || '0') || 0;
    totalPoints = prev + pointsEarned;
    window.localStorage.setItem(key, String(totalPoints));
  }

  const voteId = `mock-${params.slug}-${params.choice}`;
  const shareUrl = buildDuelShareUrl({
    slug: params.slug,
    referralCode: params.referralCode,
    baseUrl: params.origin,
  });

  return {
    voteId,
    slug: params.slug,
    choice: params.choice,
    chip: params.chip,
    tasteType: taste.tasteType,
    rarityText: '1 in 4',
    rarityDenominator: 4,
    crowdAgreed: params.choice !== 'c',
    pointsEarned,
    totalPoints,
    reasonStatus: 'approved',
    shareUrl,
    cardImageUrl: `/api/card/${encodeURIComponent(voteId)}?chip=${encodeURIComponent(params.chip)}&slug=${encodeURIComponent(params.slug)}`,
  };
}
