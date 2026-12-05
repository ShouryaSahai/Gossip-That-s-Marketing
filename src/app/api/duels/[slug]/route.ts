import { NextRequest } from 'next/server';
import { MOCK_PUBLIC_DUEL } from '@/lib/mock-data';
import { publicDuel } from '@/lib/server/duel';
import { fail, failed, json, oops } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

/** GET /api/duels/[slug]: the lines only. never the admin token or the vote split. */
export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    if (slug === 'demo') return json(MOCK_PUBLIC_DUEL);
    const d = await publicDuel(slug);
    if (!d) return failed(fail(404, 'NOT_FOUND', "this duel isn't here anymore."));
    return json(d);
  } catch (e) {
    return oops(e);
  }
}
