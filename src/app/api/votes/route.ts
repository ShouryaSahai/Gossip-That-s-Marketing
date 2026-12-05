import { NextResponse } from 'next/server';
import type { ApiErrorResponse } from '@/lib/contracts';

/**
 * POST /api/votes (PRD section 7)
 * Owner: Sujay (branch: feat/api)
 * TODO: validate 20-30 word reason, run rule + Gemini moderation, enforce 1 vote per guest/duel
 * and 20 votes/hour/guest+IP rate limit, compute taste type + rarity, return VoteResultResponse.
 */
export async function POST() {
  const body: ApiErrorResponse = {
    error: 'not implemented yet — feat/api (sujay)',
    code: 'SERVER_ERROR',
  };
  return NextResponse.json(body, { status: 501 });
}
