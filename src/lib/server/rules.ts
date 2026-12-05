// cheap checks that run before any ai call. the server runs them on every text, the client runs
// wordCount and the length checks too, but the server never trusts the client.
import { DUEL_LIMITS } from '../config';

const REASON_MIN = DUEL_LIMITS.MIN_REASON_WORDS;
const REASON_MAX = DUEL_LIMITS.MAX_REASON_WORDS;
const OPTION_MAX = DUEL_LIMITS.MAX_OPTION_CHARS;
const REWRITE_MAX = DUEL_LIMITS.MAX_REWRITE_WORDS;

export function words(text: string): string[] {
  return String(text || '').trim().split(/\s+/).filter(Boolean);
}
export function wordCount(text: string): number {
  return words(text).length;
}

const ABUSE = [
  'idiot', 'stupid', 'moron', 'shut up', 'loser', 'dumb', 'kill yourself', 'hate you',
  'fuck', 'shit', 'bitch', 'bastard', 'asshole', 'dick', 'crap', 'chutiya', 'bhenchod', 'madarchod', 'gandu', 'saala', 'kutta',
];
// no jokes on religion, caste, politics, bodies or gender
const SENSITIVE = [
  'religion', 'hindu', 'muslim', 'christian', 'sikh', 'jain', 'temple', 'mosque', 'church', 'god', 'allah', 'jesus',
  'caste', 'dalit', 'brahmin', 'politics', 'election', 'bjp', 'congress', 'modi', 'rahul gandhi', 'aap',
  'slut', 'tranny', 'ugly',
];
// real brands are not allowed in duels or reasons
const BRANDS = [
  'nike', 'adidas', 'puma', 'apple', 'iphone', 'google', 'amazon', 'flipkart', 'myntra', 'meesho', 'starbucks', 'coca-cola', 'coke',
  'pepsi', 'zomato', 'swiggy', 'blinkit', 'zepto', 'tata', 'amul', 'nescafe', 'nestle', 'maggi', "mcdonald", 'kfc', 'dominos',
  "domino's", 'samsung', 'oneplus', 'nykaa', 'mamaearth', 'cult.fit', 'duolingo', 'notion', 'netflix', 'spotify',
  'instagram', 'facebook', 'whatsapp', 'youtube', 'tesla', 'uber', 'ola', 'rapido', 'paytm', 'phonepe', 'cred', 'zara', 'h&m',
  'lakme', 'loreal', "l'oreal", 'red bull', 'bisleri', 'britannia', 'parle', 'haldiram', 'cadbury', 'lays', "lay's",
];

const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|in|io|co|net|org|app|ai|xyz|me)\b)/i;
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;

function hasTerm(text: string, list: string[]): string | null {
  const t = ' ' + text.toLowerCase().replace(/[^a-z0-9&'.\- ]+/g, ' ') + ' ';
  for (const term of list) {
    const re = new RegExp(`(^|[^a-z0-9])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`);
    if (re.test(t)) return term;
  }
  return null;
}

export type RuleResult = { ok: true } | { ok: false; code: string; message: string };

function common(text: string): RuleResult {
  if (LINK.test(text) || EMAIL.test(text)) return { ok: false, code: 'link', message: 'no links or emails here, just words.' };
  if (PHONE.test(text)) return { ok: false, code: 'phone', message: 'no phone numbers here, just words.' };
  if (hasTerm(text, ABUSE)) return { ok: false, code: 'abuse', message: "let's keep it kind. try saying that another way." };
  if (hasTerm(text, SENSITIVE)) return { ok: false, code: 'sensitive', message: 'we keep religion, caste, politics, bodies and gender out of this one.' };
  const brand = hasTerm(text, BRANDS);
  if (brand) return { ok: false, code: 'brand', message: 'no real brand names, please. make one up instead.' };
  return { ok: true };
}

function mashing(text: string): boolean {
  const ws = words(text.toLowerCase());
  if (!ws.length) return false;
  // keyboard mashing: long words with no vowels, or one character repeated
  const bad = ws.filter((w) => !/^[\d.,+()-]+$/.test(w) && ((w.length >= 5 && !/[aeiouy]/.test(w)) || /(.)\1{3,}/.test(w)));
  return bad.length >= 2 || bad.length / ws.length > 0.2;
}

function repeats(text: string): boolean {
  const ws = words(text.toLowerCase().replace(/[^a-z0-9' ]+/g, ' '));
  if (ws.length < 4) return false;
  // the same word three times in a row, or one word making up over a third of the reason
  for (let i = 2; i < ws.length; i++) if (ws[i] === ws[i - 1] && ws[i] === ws[i - 2]) return true;
  const counts = new Map<string, number>();
  for (const w of ws) counts.set(w, (counts.get(w) || 0) + 1);
  const stop = new Set(['the', 'a', 'and', 'it', 'is', 'i', 'to', 'of', 'this', 'one', 'that', 'more', 'me']);
  for (const [w, c] of counts) if (!stop.has(w) && c / ws.length > 0.34) return true;
  return false;
}

export function checkOption(text: string): RuleResult {
  const t = String(text || '').trim();
  if (!t) return { ok: false, code: 'empty', message: 'each line needs some words.' };
  if (t.length > OPTION_MAX) return { ok: false, code: 'long', message: `keep each line to ${OPTION_MAX} characters.` };
  if (mashing(t)) return { ok: false, code: 'mash', message: "that doesn't look like an ad line yet." };
  return common(t);
}

export function checkReason(text: string, starter?: string): RuleResult {
  const t = String(text || '').trim();
  const n = wordCount(t);
  if (n < REASON_MIN || n > REASON_MAX) {
    return { ok: false, code: 'count', message: `your reason needs ${REASON_MIN} to ${REASON_MAX} words. you have ${n}.` };
  }
  if (starter) {
    const extra = n - wordCount(starter);
    if (t.toLowerCase().startsWith(starter.toLowerCase().trim()) && extra < 5) {
      return { ok: false, code: 'starter', message: 'make it yours: add a few words of your own.' };
    }
  }
  if (mashing(t)) return { ok: false, code: 'mash', message: "that looks like keyboard mashing. tell us the real reason." };
  if (repeats(t)) return { ok: false, code: 'repeat', message: 'a few words are doing all the work. say it a different way.' };
  return common(t);
}

export function checkRewrite(text: string): RuleResult {
  const t = String(text || '').trim();
  const n = wordCount(t);
  if (!n) return { ok: false, code: 'empty', message: 'write your line first.' };
  if (n > REWRITE_MAX) return { ok: false, code: 'count', message: `keep it to ${REWRITE_MAX} words. you have ${n}.` };
  if (mashing(t) || repeats(t)) return { ok: false, code: 'mash', message: "that doesn't look like an ad line yet." };
  return common(t);
}

export function checkNickname(text: string): boolean {
  return common(text).ok && !mashing(text);
}
