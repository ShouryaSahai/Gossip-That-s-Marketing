import { NextRequest, NextResponse } from 'next/server';
import type { ApiErrorResponse, LeaderboardResponse } from '@/lib/contracts';

/**
 * GET /api/leaderboard/[slug] (P1, PRD section 7)
 * Owner: Sujay (branch: feat/api)
 * TODO: return weekly top nicknames + points for this duel.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (slug === 'demo') {
    const mock: LeaderboardResponse = {
      slug: 'demo',
      window: 'weekly',
      entries: [
        { rank: 1, nickname: 'marmalade-14', points: 14 },
        { rank: 2, nickname: 'strawberry-07', points: 7 },
      ],
    };
    return NextResponse.json(mock);
  }
  const body: ApiErrorResponse = {
    error: 'not implemented yet (P1) — feat/api (sujay)',
    code: 'SERVER_ERROR',
  };
  return NextResponse.json(body, { status: 501 });
}
