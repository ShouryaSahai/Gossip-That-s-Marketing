import { ipHash, limited } from '@/lib/server/guard';
import { body, failed, json, oops, originOf, tooMany } from '@/lib/server/http';
import { castVote } from '@/lib/server/duel';
import { RATE_LIMITS } from '@/lib/config';

export const dynamic = 'force-dynamic';

/** POST /api/votes: 20 to 30 word reason, one vote per guest per duel, taste type, rarity, points. */
export async function POST(req: Request) {
  try {
    const ip = ipHash(req);
    const b = await body(req);
    if (limited('vote-ip:' + ip, RATE_LIMITS.VOTES_PER_HOUR) || limited('vote-guest:' + String(b.guestId).slice(0, 64), RATE_LIMITS.VOTES_PER_HOUR)) {
      return tooMany();
    }
    const r = await castVote(
      { slug: b.slug, guestId: b.guestId, choice: b.choice, chip: b.chip, reason: b.reason, refCode: b.refCode, rewrite: b.rewrite, ipHash: ip },
      originOf(req),
    );
    if (!r.ok) return failed(r);
    return json(r.result);
  } catch (e) {
    return oops(e);
  }
}
