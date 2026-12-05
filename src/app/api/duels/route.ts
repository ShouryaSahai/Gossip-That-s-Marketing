import { limited, ipHash } from '@/lib/server/guard';
import { body, failed, json, oops, originOf, tooMany } from '@/lib/server/http';
import { createDuel } from '@/lib/server/duel';
import { RATE_LIMITS } from '@/lib/config';
import type { CreateDuelResponse } from '@/lib/contracts';

export const dynamic = 'force-dynamic';

/** POST /api/duels: rules + ai moderation, 5 duels per hour per ip, returns the two links. */
export async function POST(req: Request) {
  try {
    if (limited('duel:' + ipHash(req), RATE_LIMITS.DUELS_PER_HOUR)) return tooMany();
    const b = await body(req);
    const r = await createDuel({ category: b.category, optionA: b.optionA, optionB: b.optionB, optionC: b.optionC });
    if (!r.ok) return failed(r);
    const origin = originOf(req);
    const res: CreateDuelResponse = {
      slug: r.slug,
      adminToken: r.adminToken,
      publicUrl: `${origin}/d/${r.slug}`,
      resultsUrl: `${origin}/r/${r.adminToken}`,
    };
    return json(res, 201);
  } catch (e) {
    return oops(e);
  }
}
