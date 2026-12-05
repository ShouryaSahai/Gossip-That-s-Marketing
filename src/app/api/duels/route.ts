import { NextResponse } from 'next/server';
import type { ApiErrorResponse } from '@/lib/contracts';

/**
 * POST /api/duels (PRD section 7)
 * Owner: Sujay (branch: feat/api)
 * TODO: validate category + options (max 140 chars), run rule + Gemini moderation,
 * enforce 5 duels/hour/IP rate limit, insert into Supabase `duels`, return CreateDuelResponse.
 */
export async function POST() {
  const body: ApiErrorResponse = {
    error: 'not implemented yet — feat/api (sujay)',
    code: 'SERVER_ERROR',
  };
  return NextResponse.json(body, { status: 501 });
}
