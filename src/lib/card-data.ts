import {
  buildShortDisplayLink,
  DUEL_CATEGORIES,
  POINTS_RULES,
  REASON_CHIPS,
  TASTE_BY_CHIP,
  type ReasonChipKey,
} from './config';
import type { DuelCategory, DuelChoice, OgDuelPayload, ShareCardPayload } from './contracts';

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/+$/, '') || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SUPABASE_TIMEOUT_MS = 3000;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-zA-Z0-9_-]{1,32}$/;
const RARITY_REGEX = /^(?:1 in [1-9]\d{0,3}|first of your kind here|most common here)$/;

export function hasSupabaseConfig(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

function isReasonChip(value: string | null | undefined): value is ReasonChipKey {
  return Boolean(value && (REASON_CHIPS as readonly string[]).includes(value));
}

function isDuelCategory(value: string | null | undefined): value is DuelCategory {
  return Boolean(value && (DUEL_CATEGORIES as readonly string[]).includes(value));
}

function isDuelChoice(value: string | null | undefined): value is DuelChoice {
  return value === 'a' || value === 'b' || value === 'c';
}

function clampText(value: string | null | undefined, maxLen: number, fallback: string): string {
  if (!value) return fallback;
  const cleaned = value.replace(/[\r\n\t]+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function parseSafeInt(value: string | null | undefined, fallback: number, min = 0, max = 9999): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

async function supabaseSelectList<T>(pathWithQuery: string): Promise<T[] | null> {
  if (!hasSupabaseConfig()) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathWithQuery}`, {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as T[];
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

async function supabaseSelectOne<T>(pathWithQuery: string): Promise<T | null> {
  const rows = await supabaseSelectList<T>(pathWithQuery);
  return rows && rows.length > 0 ? rows[0] : null;
}

interface SupabaseVoteRow {
  id: string;
  duel_id: string;
  chip: string;
  choice: string;
}

interface SupabaseDuelCardRow {
  id: string;
  slug: string;
  vote_count: number;
}

interface SupabaseDuelOgRow {
  id: string;
  slug: string;
  category: string;
  option_c: string | null;
  vote_count: number;
}

async function countVotesWithChip(duelId: string, chip: string): Promise<number | null> {
  if (!hasSupabaseConfig()) return null;
  try {
    const url = `${SUPABASE_URL}/rest/v1/votes?select=id&duel_id=eq.${encodeURIComponent(
      duelId
    )}&chip=eq.${encodeURIComponent(chip)}&reason_status=eq.approved`;
    const res = await fetch(url, {
      method: 'HEAD',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        Prefer: 'count=exact',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const contentRange = res.headers.get('content-range');
    if (!contentRange) return null;
    const totalPart = contentRange.split('/')[1];
    const count = Number.parseInt(totalPart || '', 10);
    return Number.isFinite(count) ? count : null;
  } catch {
    return null;
  }
}

async function computeCrowdAgreed(
  duelId: string,
  voterChoice: string,
  totalVotes: number
): Promise<boolean | null> {
  if (totalVotes < 3 || !isDuelChoice(voterChoice)) {
    return null;
  }
  const rows = await supabaseSelectList<{ choice: string }>(
    `votes?select=choice&duel_id=eq.${encodeURIComponent(
      duelId
    )}&reason_status=eq.approved&limit=5000`
  );
  if (!rows || rows.length < 3) {
    return null;
  }
  const counts: Record<DuelChoice, number> = { a: 0, b: 0, c: 0 };
  for (const row of rows) {
    if (isDuelChoice(row.choice)) {
      counts[row.choice] += 1;
    }
  }
  const maxVotes = Math.max(counts.a, counts.b, counts.c);
  if (maxVotes === 0) return null;
  return counts[voterChoice] === maxVotes;
}

export function formatRarityText(totalVotes: number, sameChipVotes: number): string {
  if (totalVotes <= 1 || sameChipVotes <= 1) {
    return 'first of your kind here';
  }
  const n = Math.max(1, Math.round(totalVotes / sameChipVotes));
  return n === 1 ? 'most common here' : `1 in ${n}`;
}

/**
 * Resolves share card data for /api/card/[voteId].
 * Never queries or returns ad option text (PRD 5.5: do not reveal the options).
 * Returns null when Supabase is configured and a non-demo voteId is missing or invalid.
 */
export async function resolveShareCardPayload(
  voteId: string,
  searchParams: URLSearchParams
): Promise<ShareCardPayload | null> {
  if (voteId !== 'demo' && !hasSupabaseConfig()) {
    // no supabase: duels made through our own api live in the local store (.data/db.json)
    const { localCardPayload } = await import('./server/duel');
    const local = await localCardPayload(voteId).catch(() => null);
    if (local) return local;
  }
  if (voteId !== 'demo' && hasSupabaseConfig()) {
    if (!UUID_REGEX.test(voteId)) {
      return null;
    }
    const vote = await supabaseSelectOne<SupabaseVoteRow>(
      `votes?select=id,duel_id,chip,choice&id=eq.${encodeURIComponent(voteId)}&limit=1`
    );
    if (!vote) {
      return null;
    }
    const duel = await supabaseSelectOne<SupabaseDuelCardRow>(
      `duels?select=id,slug,vote_count&id=eq.${encodeURIComponent(vote.duel_id)}&limit=1`
    );
    if (!duel) {
      return null;
    }
    const chip: ReasonChipKey = isReasonChip(vote.chip) ? vote.chip : 'bolder';
    const chipMeta = TASTE_BY_CHIP[chip];
    const slug = duel.slug;
    const totalVotes = duel.vote_count || 1;

    const [sameChipResult, crowdAgreed] = await Promise.all([
      countVotesWithChip(vote.duel_id, chip),
      computeCrowdAgreed(vote.duel_id, vote.choice, totalVotes),
    ]);

    return {
      voteId: vote.id,
      slug,
      chip,
      tasteType: chipMeta.tasteType,
      rarityText: formatRarityText(totalVotes, sameChipResult ?? 1),
      points: POINTS_RULES.VOTE,
      crowdAgreed,
      shortLink: buildShortDisplayLink(slug),
    };
  }

  const paramChip = searchParams.get('chip');
  const fallbackChip: ReasonChipKey = isReasonChip(paramChip) ? paramChip : 'bolder';
  const meta = TASTE_BY_CHIP[fallbackChip];

  const rawSlug = clampText(searchParams.get('slug'), 32, 'demo');
  const slug = SLUG_REGEX.test(rawSlug) ? rawSlug : 'demo';

  const rawRarity = clampText(searchParams.get('rarity'), 40, '1 in 9').toLowerCase();
  const rarityText = RARITY_REGEX.test(rawRarity) ? rawRarity : '1 in 9';

  const points = parseSafeInt(searchParams.get('points'), POINTS_RULES.VOTE, 0, 999);
  const agreedRaw = searchParams.get('agreed');
  const crowdAgreed =
    agreedRaw === '1' || agreedRaw === 'true'
      ? true
      : agreedRaw === '0' || agreedRaw === 'false'
      ? false
      : null;

  return {
    voteId,
    slug,
    chip: fallbackChip,
    tasteType: meta.tasteType,
    rarityText,
    points,
    crowdAgreed,
    shortLink: buildShortDisplayLink(slug),
  };
}

/**
 * Resolves public link preview data for /api/og/[slug].
 * Returns null when Supabase is configured and a non-demo slug is missing or invalid.
 */
export async function resolveOgDuelPayload(
  slug: string,
  searchParams: URLSearchParams
): Promise<OgDuelPayload | null> {
  if (slug !== 'demo' && !hasSupabaseConfig()) {
    const { localOgPayload } = await import('./server/duel');
    const local = await localOgPayload(slug).catch(() => null);
    if (local) return local;
  }
  if (slug !== 'demo' && hasSupabaseConfig()) {
    if (!SLUG_REGEX.test(slug)) {
      return null;
    }
    const duel = await supabaseSelectOne<SupabaseDuelOgRow>(
      `duels?select=id,slug,category,option_c,vote_count&slug=eq.${encodeURIComponent(slug)}&limit=1`
    );
    if (!duel) {
      return null;
    }
    return {
      slug: duel.slug,
      category: isDuelCategory(duel.category) ? duel.category : 'd2c & retail',
      voteCount: duel.vote_count || 0,
      hasThirdOption: Boolean(duel.option_c),
    };
  }

  const rawSlug = clampText(slug, 32, 'demo');
  const safeSlug = SLUG_REGEX.test(rawSlug) ? rawSlug : 'demo';
  const rawCategory = clampText(searchParams.get('category'), 32, 'd2c & retail').toLowerCase();
  const category = isDuelCategory(rawCategory) ? rawCategory : 'd2c & retail';

  return {
    slug: safeSlug,
    category,
    voteCount: parseSafeInt(searchParams.get('votes'), 0, 0, 999999),
    hasThirdOption: searchParams.get('c') === '1',
  };
}
