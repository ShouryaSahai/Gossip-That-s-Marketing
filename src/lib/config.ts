/**
 * Central configuration constants for jammie duel.
 * Keep TOOL_NAME in one place so every waitlist UTM link and submission matches.
 */

export const TOOL_NAME = 'jammie-duel' as const;

export function normalizeSiteUrl(raw?: string | null): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return 'http://localhost:3000';
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return 'http://localhost:3000';
  }
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const ANALYTICS_ID = (process.env.NEXT_PUBLIC_ANALYTICS_ID || '').trim();

export function getServerToolName(): string {
  const raw = process.env.TOOL_NAME?.trim().toLowerCase();
  if (raw && /^[a-z0-9-]+$/.test(raw)) {
    return raw;
  }
  return TOOL_NAME;
}

/**
 * Exact waitlist URL required by PRD section 5.9:
 * https://jammie.ai/?utm_source=viralhack&utm_campaign=TOOL_NAME
 */
export function getJammieWaitlistUrl(toolName: string = TOOL_NAME): string {
  const safeName = /^[a-z0-9-]+$/.test(toolName) ? toolName : TOOL_NAME;
  return `https://jammie.ai/?utm_source=viralhack&utm_campaign=${safeName}`;
}

/**
 * Shared duel link format required by PRD section 5.5:
 * https://SITE/d/SLUG?ref=share&r=CODE
 */
export function buildDuelShareUrl(params: {
  slug: string;
  referralCode?: string | null;
  baseUrl?: string;
}): string {
  const base = normalizeSiteUrl(params.baseUrl || SITE_URL);
  const slug = encodeURIComponent(params.slug);
  const url = new URL(`${base}/d/${slug}`);
  url.searchParams.set('ref', 'share');
  if (params.referralCode && params.referralCode.trim()) {
    url.searchParams.set('r', params.referralCode.trim());
  }
  return url.toString();
}

export function buildShortDisplayLink(slug: string, baseUrl: string = SITE_URL): string {
  const host = baseUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  return `${host}/d/${slug}?ref=share`;
}

export function buildWhatsAppShareUrl(shareUrl: string, text: string): string {
  const combined = `${text} ${shareUrl}`.trim();
  return `https://wa.me/?text=${encodeURIComponent(combined)}`;
}

export function buildLinkedInShareUrl(shareUrl: string): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
}

export const DUEL_CATEGORIES = [
  'd2c & retail',
  'saas & apps',
  'food & drink',
  'fashion & beauty',
  'local & services',
] as const;

export const REASON_CHIPS = [
  'clearer',
  'funnier',
  'bolder',
  'more trustworthy',
  'fresher',
  'simpler',
] as const;

export type ReasonChipKey = (typeof REASON_CHIPS)[number];

export interface TasteProfileMeta {
  chip: ReasonChipKey;
  tasteType: string;
  tagline: string;
  starterSentence: string;
  flavour: 'blueberry' | 'marmalade' | 'strawberry' | 'juniper' | 'kiwi' | 'blackcurrant';
  accentHex: string;
  lidHex: string;
  mascotImage: string;
}

export const TASTE_BY_CHIP: Record<ReasonChipKey, TasteProfileMeta> = {
  clearer: {
    chip: 'clearer',
    tasteType: 'the clear-headed',
    tagline: 'you cut the fog before anyone else finishes reading.',
    starterSentence: 'this line told me what the product actually does right away without making me guess or decode ',
    flavour: 'blueberry',
    accentHex: '#2F6FDE',
    lidHex: '#A9CDFF',
    mascotImage: '/jammie/mascot/strawberry-happy.png',
  },
  funnier: {
    chip: 'funnier',
    tasteType: 'the joker',
    tagline: 'if an ad makes you smirk, it already beat half the feed.',
    starterSentence: 'this line actually made me smile instead of scrolling past because the wording feels human and ',
    flavour: 'marmalade',
    accentHex: '#F28C1B',
    lidHex: '#FFE08A',
    mascotImage: '/jammie/mascot/marmalade-happy.png',
  },
  bolder: {
    chip: 'bolder',
    tasteType: 'the bold one',
    tagline: 'safe copy puts you to sleep. you back the sharp hook.',
    starterSentence: 'this line takes a real stand right in the first few words and makes me curious enough to ',
    flavour: 'strawberry',
    accentHex: '#D7192F',
    lidHex: '#F5A54A',
    mascotImage: '/jammie/mascot/strawberry-celebrating.png',
  },
  'more trustworthy': {
    chip: 'more trustworthy',
    tasteType: 'the trust-builder',
    tagline: 'you spot hype fast and pick the line you would actually believe.',
    starterSentence: 'this line sounds honest and grounded without overpromising, which makes me way more likely to ',
    flavour: 'juniper',
    accentHex: '#0F9FA8',
    lidHex: '#B4EEEB',
    mascotImage: '/jammie/mascot/strawberry-wink.png',
  },
  fresher: {
    chip: 'fresher',
    tasteType: 'the fresh one',
    tagline: 'you spot recycled templates a mile away and back original phrasing.',
    starterSentence: 'this line feels genuinely new and unexpected compared to the usual ads in my feed because ',
    flavour: 'kiwi',
    accentHex: '#22A06B',
    lidHex: '#BFEBD2',
    mascotImage: '/jammie/mascot/strawberry-happy.png',
  },
  simpler: {
    chip: 'simpler',
    tasteType: 'the minimalist',
    tagline: 'fewer words, sharper point. nothing extra survives your cut.',
    starterSentence: 'this line says more in fewer words and gets straight to the point without any extra fluff ',
    flavour: 'blackcurrant',
    accentHex: '#5B2C8A',
    lidHex: '#B9A3E3',
    mascotImage: '/jammie/mascot/blackcurrant-happy.png',
  },
};

export const DUEL_LIMITS = {
  MAX_OPTION_CHARS: 140,
  FREE_DUELS_PER_BROWSER: 3,
  MIN_REASON_WORDS: 20,
  MAX_REASON_WORDS: 30,
  MAX_REWRITE_WORDS: 12,
  SUMMARY_MIN_REASONS: 5,
  SUMMARY_REFRESH_DELTA: 3,
} as const;

export const POINTS_RULES = {
  VOTE: 2,
  REWRITE_ADOPTED: 10,
  REFERRAL_BONUS: 5,
} as const;

export const RATE_LIMITS = {
  VOTES_PER_HOUR: 20,
  DUELS_PER_HOUR: 5,
} as const;
