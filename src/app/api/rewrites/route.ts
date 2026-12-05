import { NextResponse } from 'next/server';
import type { ApiErrorResponse } from '@/lib/contracts';

/**
 * POST /api/rewrites (P1, PRD section 7)
 * Owner: Sujay (branch: feat/api)
 * TODO: validate <= 12 words, moderate with rules + Gemini, save to `rewrites`.
 */
export async function POST() {
  const body: ApiErrorResponse = {
    error: 'not implemented yet (P1) — feat/api (sujay)',
    code: 'SERVER_ERROR',
  };
  return NextResponse.json(body, { status: 501 });
}
