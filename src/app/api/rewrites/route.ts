import { ipHash, limited } from '@/lib/server/guard';
import { body, failed, json, oops, tooMany } from '@/lib/server/http';
import { addRewrite } from '@/lib/server/duel';

export const dynamic = 'force-dynamic';

/** POST /api/rewrites (P1): a voter's own 12-word line, one per duel. */
export async function POST(req: Request) {
  try {
    if (limited('rewrite:' + ipHash(req), 20)) return tooMany();
    const b = await body(req);
    const r = await addRewrite({ slug: b.slug, guestId: b.guestId, text: b.text });
    if (!r.ok) return failed(r);
    return json({ id: r.id, status: r.status }, 201);
  } catch (e) {
    return oops(e);
  }
}
