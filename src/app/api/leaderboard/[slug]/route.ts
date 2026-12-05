import { NextRequest } from 'next/server';
import type { LeaderboardResponse } from '@/lib/contracts';
import { leaderboard } from '@/lib/server/duel';
import { fail, failed, json, oops } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** GET /api/leaderboard/[slug] (P1): this week's top nicknames on a duel. */
export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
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
      return json(mock);
    }
    const r = await leaderboard(slug);
    if (!r) return failed(fail(404, 'NOT_FOUND', "this duel isn't here anymore."));
    return json(r);
  } catch (e) {
    return oops(e);
  }
}
