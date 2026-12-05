import { body, failed, json, oops } from '@/lib/server/http';
import { actOnRewrite } from '@/lib/server/duel';

export const dynamic = 'force-dynamic';

/** POST /api/adopt (P1): the maker adopts (+10 points to the writer), hides or reports a rewrite. */
export async function POST(req: Request) {
  try {
    const b = await body(req);
    const r = await actOnRewrite({ adminToken: b.adminToken, rewriteId: b.rewriteId, action: b.action });
    if (!r.ok) return failed(r);
    return json(r);
  } catch (e) {
    return oops(e);
  }
}
