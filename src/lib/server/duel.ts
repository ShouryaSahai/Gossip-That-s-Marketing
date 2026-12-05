// the game's rules, written against src/lib/contracts.ts. api routes stay thin and call these.
import {
  DUEL_CATEGORIES,
  DUEL_LIMITS,
  POINTS_RULES,
  TASTE_BY_CHIP,
  REASON_CHIPS,
  buildDuelShareUrl,
  buildShortDisplayLink,
  type ReasonChipKey,
} from '../config';
import { formatRarityText } from '../card-data';
import type {
  AiSummary,
  DuelCategory,
  DuelChoice,
  DuelResultsResponse,
  LeaderboardResponse,
  OgDuelPayload,
  PublicDuelResponse,
  ShareCardPayload,
  VoteResultResponse,
} from '../contracts';
import { summarise, moderate, keywordSummary, type VoteForSummary } from './ai';
import { db, UniqueError, type Row } from './db';
import { clean, isoWeek, randomId } from './guard';
import { fail, type Fail } from './http';
import { checkOption, checkReason, checkRewrite, checkNickname } from './rules';

const REFERRAL_HOLD_MS = 24 * 60 * 60 * 1000;
const REFERRAL_DAILY_CAP = 10;

type Duel = {
  id: string;
  slug: string;
  admin_token: string;
  category: DuelCategory;
  option_a: string;
  option_b: string;
  option_c: string | null;
  vote_count: number;
  ai_summary: AiSummary | null;
  ai_summary_at: string | null;
  ai_summary_count: number | null;
};

const isChip = (x: unknown): x is ReasonChipKey => typeof x === 'string' && (REASON_CHIPS as readonly string[]).includes(x);
const isCategory = (x: string): x is DuelCategory => (DUEL_CATEGORIES as readonly string[]).includes(x);

function optionsOf(d: Duel): Partial<Record<DuelChoice, string>> {
  const o: Partial<Record<DuelChoice, string>> = { a: d.option_a, b: d.option_b };
  if (d.option_c) o.c = d.option_c;
  return o;
}
const choicesOf = (d: Duel) => Object.keys(optionsOf(d)) as DuelChoice[];

// ---------- maker ----------
export async function createDuel(input: { category: unknown; optionA: unknown; optionB: unknown; optionC?: unknown }) {
  const category = clean(input.category, 40);
  if (!isCategory(category)) return fail(400, 'INVALID_INPUT', 'pick what it is for first.');
  const opts = [input.optionA, input.optionB, input.optionC].map((o) => clean(o, 400)).filter(Boolean);
  if (!clean(input.optionA, 400) || !clean(input.optionB, 400)) return fail(400, 'INVALID_INPUT', 'add at least two lines.');
  for (let i = 0; i < opts.length; i++) {
    const r = checkOption(opts[i]);
    if (r.ok === false) return fail(422, 'MODERATION_REJECTED', `line ${'abc'[i]}: ${r.message}`);
  }
  const lower = opts.map((o) => o.toLowerCase());
  if (new Set(lower).size !== lower.length) return fail(422, 'INVALID_INPUT', 'two of your lines are the same. change one.');

  const ai = await moderate(opts.map((o, i) => `${'abc'[i]}: ${o}`).join('\n'), 'These are ad lines a marketer wrote for a made-up brand.');
  if (ai.verdict !== 'approved') {
    return fail(422, 'MODERATION_REJECTED', ai.why === 'brand' ? 'no real brand names, please. make one up instead.' : "one of those lines won't work here. try saying it another way.");
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const row = await db.insert('duels', {
        slug: randomId(7),
        admin_token: randomId(20),
        category,
        option_a: opts[0],
        option_b: opts[1],
        option_c: opts[2] || null,
        vote_count: 0,
        ai_summary: null,
        ai_summary_at: null,
        ai_summary_count: 0,
      });
      return { ok: true as const, slug: row.slug as string, adminToken: row.admin_token as string };
    } catch (e) {
      if (!(e instanceof UniqueError)) throw e;
    }
  }
  return fail(500, 'SERVER_ERROR', 'something jammed. try again.');
}

export async function duelBySlug(slug: string): Promise<Duel | null> {
  const s = clean(slug, 40);
  if (!s) return null;
  return ((await db.select('duels', { slug: s }))[0] as unknown as Duel) || null;
}
async function duelByToken(token: unknown): Promise<Duel | null> {
  const t = clean(token, 60);
  if (!t) return null;
  return ((await db.select('duels', { admin_token: t }))[0] as unknown as Duel) || null;
}

export async function publicDuel(slug: string): Promise<PublicDuelResponse | null> {
  const d = await duelBySlug(slug);
  if (!d) return null;
  return { slug: d.slug, category: d.category, optionA: d.option_a, optionB: d.option_b, optionC: d.option_c, voteCount: d.vote_count || 0 };
}

// ---------- guests ----------
async function ensureGuest(guestId: string, ipHash: string, refCode?: string) {
  const id = clean(guestId, 64);
  if (!/^[a-z0-9_-]{8,64}$/i.test(id)) return null;
  const found = (await db.select('guests', { id }))[0];
  if (found) return found;
  let nick = nicknameFor();
  for (let i = 0; i < 5 && !checkNickname(nick); i++) nick = nicknameFor();
  let referredBy: string | null = null;
  if (refCode) {
    const ref = (await db.select('guests', { code: clean(refCode, 16) }))[0];
    // no self-referral by device or ip
    if (ref && ref.id !== id && ref.ip_hash !== ipHash) referredBy = ref.id as string;
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.insert('guests', { id, nickname: nick, code: randomId(6), points: 0, referred_by: referredBy, ip_hash: ipHash });
    } catch (e) {
      if (!(e instanceof UniqueError)) throw e;
      const again = (await db.select('guests', { id }))[0];
      if (again) return again;
    }
  }
  return null;
}

const FLAVOURS = ['strawberry', 'marmalade', 'blackcurrant', 'cherry', 'blueberry', 'kiwi', 'honey', 'fig', 'juniper', 'dragonfruit', 'gooseberry', 'damson'];
function nicknameFor() {
  return `${FLAVOURS[Math.floor(Math.random() * FLAVOURS.length)]}-${String(10 + Math.floor(Math.random() * 90))}`;
}

async function pointsOf(guestId: string) {
  const rows = await db.select('points_ledger', { guest_id: guestId });
  const now = Date.now();
  let available = 0;
  for (const r of rows) if (Date.parse(String(r.available_at)) <= now) available += Number(r.delta);
  return available;
}

async function award(guestId: string, delta: number, reason: string, duelId: string | null, refId: string, holdMs = 0) {
  await db.insert('points_ledger', {
    guest_id: guestId,
    duel_id: duelId,
    delta,
    reason,
    ref_id: refId,
    available_at: new Date(Date.now() + holdMs).toISOString(),
    week: isoWeek(),
  });
}

// the referrer gets 5 once, when the friend's first approved vote lands; held 24 hours, capped per day
async function referralBonus(guest: Row, duelId: string) {
  const referrer = guest.referred_by as string | null;
  if (!referrer) return;
  const approved = (await db.select('votes', { guest_id: guest.id as string, reason_status: 'approved' })).length;
  if (approved !== 1) return;
  const ledger = await db.select('points_ledger', { guest_id: referrer, reason: 'referral' });
  if (ledger.some((r) => r.ref_id === guest.id)) return;
  const today = new Date().toISOString().slice(0, 10);
  if (ledger.filter((r) => String(r.created_at).startsWith(today)).length >= REFERRAL_DAILY_CAP) return;
  await award(referrer, POINTS_RULES.REFERRAL_BONUS, 'referral', duelId, guest.id as string, REFERRAL_HOLD_MS);
}

// ---------- voter ----------
export async function castVote(
  input: { slug: unknown; guestId: unknown; choice: unknown; chip: unknown; reason: unknown; refCode?: unknown; rewrite?: unknown; ipHash: string },
  origin: string,
) {
  const duel = await duelBySlug(String(input.slug || ''));
  if (!duel) return fail(404, 'NOT_FOUND', "this duel isn't here anymore.");
  const options = optionsOf(duel);
  const choice = clean(input.choice, 1).toLowerCase() as DuelChoice;
  if (!options[choice]) return fail(400, 'INVALID_INPUT', 'pick a line first.');
  if (!isChip(input.chip)) return fail(400, 'INVALID_INPUT', 'tap a reason first.');
  const chip = input.chip;
  const reason = clean(input.reason, 400);
  const rule = checkReason(reason, TASTE_BY_CHIP[chip].starterSentence.trim());
  if (rule.ok === false) return fail(422, rule.code === 'count' ? 'WORD_COUNT_INVALID' : 'MODERATION_REJECTED', rule.message);

  const refCode = clean(input.refCode, 16) || undefined;
  const guest = await ensureGuest(String(input.guestId || ''), input.ipHash, refCode);
  if (!guest) return fail(400, 'INVALID_INPUT', 'refresh the page and try again.');
  const already = (await db.select('votes', { duel_id: duel.id, guest_id: guest.id as string }))[0];
  if (already) return { ok: true as const, result: await resultFor(duel, already, guest, 0, origin) };

  const mod = await moderate(reason, `Ad lines being compared:\n${Object.entries(options).map(([k, v]) => `${k}: ${v}`).join('\n')}\nThe text is a reason someone gave for their pick.`);
  if (mod.verdict === 'rejected') {
    return fail(422, 'MODERATION_REJECTED', mod.why === 'brand' ? 'no real brand names, please.' : "let's keep it kind and on topic. try saying it another way.");
  }

  let vote: Row;
  try {
    vote = await db.insert('votes', {
      duel_id: duel.id,
      guest_id: guest.id,
      choice,
      chip,
      reason,
      reason_status: mod.verdict,
      referral_code_used: refCode || null,
    });
  } catch (e) {
    if (e instanceof UniqueError) {
      const v = (await db.select('votes', { duel_id: duel.id, guest_id: guest.id as string }))[0];
      return { ok: true as const, result: await resultFor(duel, v, guest, 0, origin) };
    }
    throw e;
  }
  const count = (await db.select('votes', { duel_id: duel.id })).length;
  await db.update('duels', { id: duel.id }, { vote_count: count });

  let earned = 0;
  if (mod.verdict === 'approved') {
    earned = POINTS_RULES.VOTE;
    await award(guest.id as string, earned, 'vote', duel.id, vote.id as string);
    await referralBonus(guest, duel.id);
  }
  // an optional rewrite can ride along with the vote; if it does not pass, the vote still counts
  if (typeof input.rewrite === 'string' && input.rewrite.trim()) {
    await addRewrite({ slug: duel.slug, guestId: guest.id, text: input.rewrite });
  }
  return { ok: true as const, result: await resultFor({ ...duel, vote_count: count }, vote, guest, earned, origin) };
}

async function resultFor(duel: Duel, vote: Row, guest: Row, earned: number, origin: string): Promise<VoteResultResponse> {
  const votes = (await db.select('votes', { duel_id: duel.id })).filter((v) => v.reason_status !== 'rejected');
  const total = votes.length;
  const chip = (isChip(vote.chip) ? vote.chip : 'bolder') as ReasonChipKey;
  const same = votes.filter((v) => v.chip === chip).length;
  const rarityText = formatRarityText(total, same);
  let crowdAgreed: boolean | null = null;
  if (total >= 3) {
    const counts = choicesOf(duel).map((k) => votes.filter((v) => v.choice === k).length);
    const top = Math.max(...counts);
    crowdAgreed = votes.filter((v) => v.choice === vote.choice).length === top;
  }
  return {
    voteId: vote.id as string,
    slug: duel.slug,
    choice: vote.choice as DuelChoice,
    chip,
    tasteType: TASTE_BY_CHIP[chip].tasteType,
    rarityText,
    rarityDenominator: rarityText.startsWith('1 in ') ? Number(rarityText.slice(5)) : 1,
    crowdAgreed,
    pointsEarned: earned,
    totalPoints: await pointsOf(guest.id as string),
    reasonStatus: vote.reason_status as VoteResultResponse['reasonStatus'],
    shareUrl: buildDuelShareUrl({ slug: duel.slug, referralCode: guest.code as string, baseUrl: origin }),
    cardImageUrl: `/api/card/${encodeURIComponent(vote.id as string)}`,
  };
}

// ---------- results (maker) ----------
export async function results(adminToken: string): Promise<DuelResultsResponse | null> {
  const duel = await duelByToken(adminToken);
  if (!duel) return null;
  const options = optionsOf(duel);
  const keys = choicesOf(duel);
  const votes = (await db.select('votes', { duel_id: duel.id })).filter((v) => v.reason_status !== 'rejected');
  const approved = votes.filter((v) => v.reason_status === 'approved');
  const total = votes.length;
  const breakdown = keys.map((k) => {
    const n = votes.filter((v) => v.choice === k).length;
    return { choice: k, label: options[k] as string, votes: n, percent: total ? Math.round((n / total) * 100) : 0 };
  });
  const max = Math.max(0, ...breakdown.map((b) => b.votes));
  const isTie = max > 0 && breakdown.filter((b) => b.votes === max).length > 1;

  const chipCounts: DuelResultsResponse['chipCounts'] = {};
  for (const v of votes) {
    const c = v.chip as ReasonChipKey;
    chipCounts[c] = (chipCounts[c] || 0) + 1;
  }

  let summary = duel.ai_summary;
  let summaryAt = duel.ai_summary_at;
  const ready = approved.length >= DUEL_LIMITS.SUMMARY_MIN_REASONS;
  const fresh = approved.length - (duel.ai_summary_count || 0);
  if (ready && (!summary || fresh >= DUEL_LIMITS.SUMMARY_REFRESH_DELTA)) {
    const input: VoteForSummary[] = approved.map((v) => ({ choice: String(v.choice), chip: String(v.chip), reason: String(v.reason) }));
    summary = await summarise(input, options as Record<string, string>);
    summaryAt = new Date().toISOString();
    await db.update('duels', { id: duel.id }, { ai_summary: summary, ai_summary_at: summaryAt, ai_summary_count: approved.length });
  }

  const rewriteRows = (await db.select('rewrites', { duel_id: duel.id })).filter((r) => r.status === 'approved');
  const rewrites: DuelResultsResponse['rewrites'] = [];
  for (const r of rewriteRows) {
    const g = (await db.select('guests', { id: r.guest_id as string }))[0];
    rewrites.push({
      id: r.id as string,
      nickname: (g?.nickname as string) || 'a guest',
      text: r.text as string,
      adopted: Boolean(r.adopted),
      hidden: Boolean(r.hidden),
      createdAt: String(r.created_at),
    });
  }
  return {
    slug: duel.slug,
    category: duel.category,
    optionA: duel.option_a,
    optionB: duel.option_b,
    optionC: duel.option_c,
    totalVotes: total,
    approvedReasonCount: approved.length,
    isTie,
    breakdown,
    chipCounts,
    summaryReady: ready && Boolean(summary),
    aiSummary: ready ? summary || keywordSummary([], options as Record<string, string>) : null,
    aiSummaryAt: summaryAt,
    rewrites,
  };
}

// ---------- rewrites, adopt, hide (P1) ----------
export async function addRewrite(input: { slug: unknown; guestId: unknown; text: unknown }) {
  const duel = await duelBySlug(String(input.slug || ''));
  if (!duel) return fail(404, 'NOT_FOUND', "this duel isn't here anymore.");
  const guestId = clean(input.guestId, 64);
  const vote = (await db.select('votes', { duel_id: duel.id, guest_id: guestId }))[0];
  if (!vote) return fail(403, 'INVALID_INPUT', 'vote first, then write your version.');
  if ((await db.select('rewrites', { duel_id: duel.id, guest_id: guestId })).length) {
    return fail(409, 'INVALID_INPUT', 'you already sent a line for this duel.');
  }
  const text = clean(input.text, 200);
  const r = checkRewrite(text);
  if (r.ok === false) return fail(422, r.code === 'count' ? 'WORD_COUNT_INVALID' : 'MODERATION_REJECTED', r.message);
  const mod = await moderate(text, 'This is an ad line a player wrote as a better version of the lines in a duel.');
  if (mod.verdict === 'rejected') return fail(422, 'MODERATION_REJECTED', "that line won't work here. try another.");
  const row = await db.insert('rewrites', { duel_id: duel.id, guest_id: guestId, text, status: mod.verdict, adopted: false, hidden: false });
  return { ok: true as const, id: row.id as string, status: mod.verdict };
}

export async function actOnRewrite(input: { adminToken: unknown; rewriteId: unknown; action: unknown }): Promise<{ ok: true; adopted?: boolean } | Fail> {
  const duel = await duelByToken(input.adminToken);
  if (!duel) return fail(403, 'NOT_FOUND', "that results link doesn't work.");
  const rw = (await db.select('rewrites', { id: clean(input.rewriteId, 64), duel_id: duel.id }))[0];
  if (!rw) return fail(404, 'NOT_FOUND', "that line isn't here.");
  const action = input.action === 'hide' || input.action === 'report' ? input.action : 'adopt';
  if (action !== 'adopt') {
    await db.update('rewrites', { id: rw.id as string }, { hidden: true });
    return { ok: true };
  }
  if (rw.status !== 'approved') return fail(404, 'NOT_FOUND', "that line isn't here.");
  if (!rw.adopted) {
    await db.update('rewrites', { id: rw.id as string }, { adopted: true });
    await award(rw.guest_id as string, POINTS_RULES.REWRITE_ADOPTED, 'adopted', duel.id, rw.id as string);
  }
  return { ok: true, adopted: true };
}

// ---------- leaderboard (P1) ----------
export async function leaderboard(slug: string): Promise<LeaderboardResponse | null> {
  const duel = await duelBySlug(slug);
  if (!duel) return null;
  const week = isoWeek();
  const rows = (await db.select('points_ledger', { duel_id: duel.id, week })).filter((r) => Date.parse(String(r.available_at)) <= Date.now());
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(r.guest_id as string, (totals.get(r.guest_id as string) || 0) + Number(r.delta));
  const top = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const entries: LeaderboardResponse['entries'] = [];
  for (const [i, [id, points]] of top.entries()) {
    const g = (await db.select('guests', { id }))[0];
    entries.push({ rank: i + 1, nickname: (g?.nickname as string) || 'a guest', points });
  }
  return { slug: duel.slug, window: 'weekly', entries };
}

// ---------- image data for the local store (Vibhor's routes use supabase when it is configured) ----------
export async function localCardPayload(voteId: string): Promise<ShareCardPayload | null> {
  const vote = (await db.select('votes', { id: clean(voteId, 64) }))[0];
  if (!vote || !isChip(vote.chip)) return null;
  const duel = ((await db.select('duels', { id: vote.duel_id as string }))[0] as unknown as Duel) || null;
  if (!duel) return null;
  const r = await resultFor(duel, vote, { id: vote.guest_id, code: '' }, 0, 'http://localhost');
  const ledger = await db.select('points_ledger', { guest_id: vote.guest_id as string, duel_id: duel.id });
  const points = ledger.filter((l) => Date.parse(String(l.available_at)) <= Date.now()).reduce((s, l) => s + Number(l.delta), 0);
  return {
    voteId: vote.id as string,
    slug: duel.slug,
    chip: vote.chip,
    tasteType: r.tasteType,
    rarityText: r.rarityText,
    points,
    crowdAgreed: r.crowdAgreed,
    shortLink: buildShortDisplayLink(duel.slug),
  };
}

export async function localOgPayload(slug: string): Promise<OgDuelPayload | null> {
  const d = await duelBySlug(slug);
  if (!d) return null;
  return { slug: d.slug, category: d.category, voteCount: d.vote_count || 0, hasThirdOption: Boolean(d.option_c) };
}
