import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  TOOL_NAME,
  normalizeSiteUrl,
  getJammieWaitlistUrl,
  buildDuelShareUrl,
  TASTE_BY_CHIP,
  REASON_CHIPS,
  DUEL_CATEGORIES,
} from '../.test-dist/lib/config.js';
import {
  formatRarityText,
  resolveShareCardPayload,
  resolveOgDuelPayload,
} from '../.test-dist/lib/card-data.js';

test('waitlist URL includes exact viralhack UTM params', () => {
  assert.equal(TOOL_NAME, 'jammie-duel');
  assert.equal(
    getJammieWaitlistUrl(),
    'https://jammie.ai/?utm_source=viralhack&utm_campaign=jammie-duel'
  );
  assert.equal(
    getJammieWaitlistUrl('BAD VALUE!'),
    'https://jammie.ai/?utm_source=viralhack&utm_campaign=jammie-duel'
  );
});

test('share URL always includes ?ref=share and optional referral code', () => {
  assert.equal(
    buildDuelShareUrl({ slug: 'abc123', baseUrl: 'https://duel.example.com' }),
    'https://duel.example.com/d/abc123?ref=share'
  );
  assert.equal(
    buildDuelShareUrl({
      slug: 'abc123',
      referralCode: 'JAR42',
      baseUrl: 'https://duel.example.com/',
    }),
    'https://duel.example.com/d/abc123?ref=share&r=JAR42'
  );
});

test('normalizeSiteUrl handles missing protocol or malformed URLs safely', () => {
  assert.equal(normalizeSiteUrl(''), 'http://localhost:3000');
  assert.equal(normalizeSiteUrl('duel.jammie.ai/'), 'https://duel.jammie.ai');
  assert.equal(normalizeSiteUrl('https://duel.jammie.ai///'), 'https://duel.jammie.ai');
  assert.equal(normalizeSiteUrl('http://[::1'), 'http://localhost:3000');
});

test('formatRarityText handles first vote, unanimous votes, and ratios', () => {
  assert.equal(formatRarityText(1, 1), 'first of your kind here');
  assert.equal(formatRarityText(5, 1), 'first of your kind here');
  assert.equal(formatRarityText(3, 3), 'most common here');
  assert.equal(formatRarityText(18, 2), '1 in 9');
});

test('resolveShareCardPayload ignores spoofed taste/rarity/options in demo mode', async () => {
  const params = new URLSearchParams({
    chip: 'fresher',
    taste: 'SPOOFED HACKER TEXT',
    rarity: '1 in 0 hacked',
    slug: 'bad slug!!',
    points: '999999',
  });
  const payload = await resolveShareCardPayload('demo', params);
  assert.ok(payload);
  assert.equal(payload.tasteType, TASTE_BY_CHIP.fresher.tasteType);
  assert.equal(payload.rarityText, '1 in 9');
  assert.equal(payload.slug, 'demo');
  assert.equal(payload.points, 999);
  assert.equal('option_a' in payload, false);
  assert.equal('option_b' in payload, false);
  assert.equal('option_c' in payload, false);
});

test('resolveOgDuelPayload constrains category to DUEL_CATEGORIES', async () => {
  const valid = await resolveOgDuelPayload(
    'demo',
    new URLSearchParams({ category: DUEL_CATEGORIES[1], votes: '12', c: '1' })
  );
  assert.ok(valid);
  assert.equal(valid.category, DUEL_CATEGORIES[1]);
  assert.equal(valid.voteCount, 12);
  assert.equal(valid.hasThirdOption, true);

  const spoofed = await resolveOgDuelPayload(
    'demo',
    new URLSearchParams({ category: 'fake brand attack' })
  );
  assert.ok(spoofed);
  assert.equal(spoofed.category, 'd2c & retail');
});

test('source copy contains no Jammie banned words', () => {
  const banned = [
    'build log',
    'stale',
    'sync',
    'scopes',
    'property id',
    'seats',
    'jobs',
    'remix',
    'brew',
    'shopos',
    'playbook',
  ];

  const filesToScan = [
    path.join(process.cwd(), 'src/lib/config.ts'),
    path.join(process.cwd(), 'src/lib/mock-data.ts'),
    path.join(process.cwd(), 'src/app/page.tsx'),
    path.join(process.cwd(), 'src/app/layout.tsx'),
    path.join(process.cwd(), 'src/app/d/[slug]/page.tsx'),
    path.join(process.cwd(), 'src/app/make/page.tsx'),
    path.join(process.cwd(), 'src/app/r/[adminToken]/page.tsx'),
    path.join(process.cwd(), 'src/components/JammieBadge.tsx'),
    path.join(process.cwd(), 'src/components/WaitlistLink.tsx'),
    path.join(process.cwd(), 'src/app/api/card/[voteId]/route.tsx'),
    path.join(process.cwd(), 'src/app/api/og/[slug]/route.tsx'),
  ];

  for (const file of filesToScan) {
    const content = fs.readFileSync(file, 'utf8').toLowerCase();
    for (const word of banned) {
      assert.equal(
        new RegExp(`\\b${word}\\b`, 'i').test(content),
        false,
        `Found banned word "${word}" in ${file}`
      );
    }
  }

  for (const chip of REASON_CHIPS) {
    assert.ok(TASTE_BY_CHIP[chip], `Missing taste profile for chip ${chip}`);
  }
});
