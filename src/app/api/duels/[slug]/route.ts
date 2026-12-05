import { NextRequest, NextResponse } from 'next/server';
import type { ApiErrorResponse } from '@/lib/contracts';
import { MOCK_PUBLIC_DUEL } from '@/lib/mock-data';

/**
 * GET /api/duels/[slug] (PRD section 7)
 * Owner: Sujay (branch: feat/api)
 * TODO: fetch public duel fields from Supabase `duels` (never expose admin_token or vote breakdown).
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (slug === 'demo') {
    return NextResponse.json(MOCK_PUBLIC_DUEL);
  }
  const body: ApiErrorResponse = {
    error: 'not implemented yet — feat/api (sujay)',
    code: 'SERVER_ERROR',
  };
  return NextResponse.json(body, { status: 501 });
}
