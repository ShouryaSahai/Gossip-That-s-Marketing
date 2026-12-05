// rate limits, hashed ips and text cleaning. limits are in memory per server instance: enough for a
// toy, and the unique (duel, guest) vote in the database is the hard stop.
import { createHash } from 'crypto';

export function ipOf(req: Request): string {
  const h = req.headers;
  return (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'local';
}
export function ipHash(req: Request): string {
  const salt = process.env.IP_HASH_SALT || process.env.IP_SALT || 'jammie-duel';
  return createHash('sha256').update(salt + ipOf(req)).digest('hex').slice(0, 24);
}

const buckets = new Map<string, number[]>();
export function limited(key: string, max: number, windowMs = 60 * 60 * 1000): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return true;
  }
  hits.push(now);
  buckets.set(key, hits);
  return false;
}

export function randomId(len = 8): string {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => a[b % a.length]).join('');
}

export function clean(s: unknown, max = 400): string {
  return String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function isoWeek(d = new Date()): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-w${String(Math.ceil(((+t - +y) / 86400000 + 1) / 7)).padStart(2, '0')}`;
}
