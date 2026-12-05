import { NextRequest, NextResponse } from 'next/server';
import type { ApiErrorResponse } from '@/lib/contracts';
import { MOCK_DUEL_RESULTS } from '@/lib/mock-data';

/**
 * GET /api/results/[adminToken] (PRD section 7)
 * Owner: Sujay (branch: feat/api)
 * TODO: fetch duel by admin_token, tally votes + chips, regenerate cached Gemini summary
 * (with keyword fallback if DAILY_AI_CAP hit or AI fails) when >=5 approved reasons & >=3 new.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ adminToken: string }> }
) {
  const { adminToken } = await context.params;
  if (adminToken === 'demo') {
    return NextResponse.json(MOCK_DUEL_RESULTS);
  }
  const body: ApiErrorResponse = {
    error: 'not implemented yet — feat/api (sujay)',
    code: 'SERVER_ERROR',
  };
  return NextResponse.json(body, { status: 501 });
}
