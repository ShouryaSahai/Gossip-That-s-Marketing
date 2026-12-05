import { NextRequest } from 'next/server';
import { MOCK_DUEL_RESULTS } from '@/lib/mock-data';
import { results } from '@/lib/server/duel';
import { fail, failed, json, oops } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** GET /api/results/[adminToken]: split, themes, cached summary (regenerates when 3 new reasons land). */
export async function GET(_req: NextRequest, context: { params: Promise<{ adminToken: string }> }) {
  try {
    const { adminToken } = await context.params;
    if (adminToken === 'demo') return json(MOCK_DUEL_RESULTS);
    const r = await results(adminToken);
    if (!r) return failed(fail(404, 'NOT_FOUND', "that results link doesn't work."));
    return json(r);
  } catch (e) {
    return oops(e);
  }
}
