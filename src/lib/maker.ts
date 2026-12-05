'use client';

import type { DuelCategory } from './contracts';

/**
 * Maker-side browser helpers (feat/maker, Shambhavi).
 * The duels a maker made are kept on this device, so they can find the private results link again.
 */

export interface SavedDuel {
  slug: string;
  adminToken: string;
  firstLine: string;
  createdAt: string;
}

const KEY = 'jd_maker_duels';

export function savedDuels(): SavedDuel[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as SavedDuel[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveDuel(duel: SavedDuel): SavedDuel[] {
  const list = [duel, ...savedDuels().filter((d) => d.adminToken !== duel.adminToken)].slice(0, 20);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // private mode: the links still show on screen
  }
  return list;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const t = document.createElement('textarea');
      t.value = text;
      t.setAttribute('readonly', '');
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** original lines for made-up brands, for "try an example". no real brands. */
export const MAKER_EXAMPLES: { category: DuelCategory; a: string; b: string }[] = [
  { category: 'food & drink', a: 'strong chai. no excuses.', b: 'the chai your grandmother would approve of.' },
  { category: 'food & drink', a: 'small-batch coffee, big-deal mornings.', b: "good coffee shouldn't need a loyalty card." },
  { category: 'food & drink', a: 'dinner in 20. dishes in none.', b: 'the meal you wanted, without the cooking.' },
  { category: 'food & drink', a: 'snacks that taste like the good part of the day.', b: 'crunch you can hear from across the room.' },
  { category: 'fashion & beauty', a: 'glow without the 12-step routine.', b: 'skincare that does the one job it promises.' },
  { category: 'fashion & beauty', a: "sunscreen you'll actually remember to wear.", b: "spf that disappears, so you don't have to." },
  { category: 'fashion & beauty', a: 'one jacket. every season. no regrets.', b: 'the jacket your friends will ask about.' },
  { category: 'saas & apps', a: 'finish your notes before your chai gets cold.', b: 'study less. remember more.' },
  { category: 'saas & apps', a: "a to-do list that doesn't guilt you.", b: 'the planner that plans around your mood.' },
  { category: 'saas & apps', a: 'stop switching tabs. start finishing things.', b: 'one app. one task. done.' },
  { category: 'd2c & retail', a: 'sneakers that survive your whole week.', b: 'walk in like you own the place.' },
  { category: 'd2c & retail', a: 'water, but you will want to finish it.', b: "hydration that doesn't taste like effort." },
  { category: 'local & services', a: '15 minutes a day. that is the whole plan.', b: 'your gym is wherever you are.' },
  { category: 'local & services', a: 'a run club with no one to impress.', b: "start where you are. we'll catch up." },
  { category: 'local & services', a: 'haircuts that look good on day three too.', b: 'walk in tired, walk out sharp.' },
];
