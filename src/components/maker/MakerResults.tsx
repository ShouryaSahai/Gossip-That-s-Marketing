'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { WaitlistLink } from '@/components/WaitlistLink';
import { trackEvent } from '@/lib/analytics';
import { DUEL_LIMITS, buildDuelShareUrl, buildWhatsAppShareUrl } from '@/lib/config';
import type { AdoptRewriteRequest, ApiErrorResponse, DuelResultsResponse } from '@/lib/contracts';
import { copyText } from '@/lib/maker';

const NEED = DUEL_LIMITS.SUMMARY_MIN_REASONS;
const POLL_MS = 10_000;

/**
 * Maker private results (PRD 5.1, 5.4, P1 adopt): live split, waiting state under 5 reasons,
 * the cached top reason, themes and suggestion, voter rewrites with adopt / hide / report.
 * Owner: Shambhavi (feat/maker). Reads GET /api/results/[adminToken] (Sujay, feat/api).
 */
export function MakerResults({ adminToken, toolName }: { adminToken: string; toolName: string }) {
  const [data, setData] = useState<DuelResultsResponse | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/results/${encodeURIComponent(adminToken)}`, { cache: 'no-store' });
      const body = (await res.json().catch(() => ({}))) as DuelResultsResponse & Partial<ApiErrorResponse>;
      if (res.ok && Array.isArray(body.breakdown)) {
        setData(body);
        setError('');
      } else if (res.status === 404) {
        setError("that results link doesn't work.");
      } else if (res.status === 501) {
        setError("results aren't switched on yet. try the sample at /r/demo.");
      } else {
        setError(body.error || "couldn't load your results.");
      }
    } catch {
      setError("you're offline or we are. we'll keep trying.");
    }
  }, [adminToken]);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  async function act(rewriteId: string, action: NonNullable<AdoptRewriteRequest['action']>) {
    setBusyId(rewriteId + action);
    const payload: AdoptRewriteRequest = { adminToken, rewriteId, action };
    try {
      const res = await fetch('/api/adopt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) await load();
      else setError("that didn't go through. try again.");
    } catch {
      setError("that didn't go through. try again.");
    } finally {
      setBusyId('');
    }
  }

  if (!data && error) {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="font-display-jam text-5xl text-fg">we can&apos;t show this duel.</h1>
        <p role="alert" className="text-base text-fg-2">{error}</p>
        <Link href="/make" className="tap-target inline-flex items-center justify-center rounded-pill bg-jam px-5 py-3 text-sm font-semibold text-on-jam hover:bg-jam-deep">
          make a duel
        </Link>
      </section>
    );
  }

  if (!data) {
    return (
      <div aria-busy="true" aria-label="loading your results" className="flex flex-col gap-3">
        {[80, 64, 64, 160].map((h, i) => (
          <div key={i} className="animate-pulse rounded-inner bg-s2" style={{ height: h }} />
        ))}
      </div>
    );
  }

  const max = Math.max(0, ...data.breakdown.map((b) => b.votes));
  const winners = data.breakdown.filter((b) => b.votes === max && max > 0).map((b) => b.choice.toUpperCase());
  const headline =
    data.totalVotes === 0
      ? 'no votes yet.'
      : data.isTie || winners.length > 1
        ? `it's a tie between ${winners.join(' and ')}.`
        : `line ${winners[0]} is winning.`;
  const shareUrl = buildDuelShareUrl({ slug: data.slug, baseUrl: window.location.origin });
  const summary = data.summaryReady ? data.aiSummary : null;
  const chips = Object.entries(data.chipCounts || {}).sort((a, b) => (b[1] || 0) - (a[1] || 0));
  const rewrites = data.rewrites.filter((r) => !r.hidden);

  return (
    <section aria-labelledby="results-title" className="flex flex-col gap-5">
      <div>
        <span className="font-mono-jam text-xs text-fg-3">
          {data.category} · {data.totalVotes} {data.totalVotes === 1 ? 'vote' : 'votes'}
        </span>
        <h1 id="results-title" className="font-display-jam mt-2 text-5xl text-fg">{headline}</h1>
        <p className="mt-2 text-xs text-fg-3">updates by itself every few seconds.</p>
        {error && <p role="status" className="mt-2 text-sm font-semibold text-jam-ink">{error}</p>}
      </div>

      <ul className="flex flex-col gap-2" aria-label="vote split">
        {data.breakdown.map((row) => {
          const win = row.votes === max && max > 0;
          return (
            <li key={row.choice} className="relative overflow-hidden rounded-inner bg-s2 px-4 py-3">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 transition-[width] duration-enter ease-enter"
                style={{ width: `${row.percent}%`, background: win ? 'rgba(215,25,47,.18)' : 'rgba(215,25,47,.09)' }}
              />
              <span className="relative flex items-baseline justify-between gap-3 text-sm font-semibold text-fg">
                <span>line {row.choice.toUpperCase()}{win ? (winners.length > 1 ? ' · tied' : ' · winning') : ''}</span>
                <span className="font-mono-jam text-xs">{row.percent}% · {row.votes}</span>
              </span>
              <span className="relative mt-1 block text-sm text-fg-1">{row.label}</span>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-3 rounded-card border border-line bg-s1 p-5 shadow-lift-1">
        <div>
          <span className="font-mono-jam text-xs text-fg-3">
            {summary
              ? summary.source === 'keyword_fallback'
                ? 'counted from the reasons (the ai was unavailable)'
                : 'summed up by ai, in its own words'
              : 'why people picked'}
          </span>
          <h2 className="font-display-jam mt-1 text-3xl text-fg">the most common reason</h2>
        </div>
        {summary ? (
          <>
            <p className="text-lg font-semibold leading-snug text-fg">{summary.top_reason}</p>
            {summary.themes.length > 0 && (
              <ul aria-label="themes" className="flex flex-wrap gap-2">
                {summary.themes.map((t) => (
                  <li key={t.label} className="rounded-pill bg-s2 px-3 py-1.5 text-sm font-semibold text-fg-1">
                    {t.label} · {t.count}
                  </li>
                ))}
              </ul>
            )}
            {summary.per_option.map((p) => (
              <p key={p.option} className="text-sm text-fg-1">
                <b className="text-fg">line {p.option.toUpperCase()}:</b> {p.top_reason}
              </p>
            ))}
            {summary.suggestion && (
              <p className="rounded-inner bg-s2 p-3 text-sm text-fg-1">
                <b className="text-fg">try this:</b> {summary.suggestion}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-base text-fg-1">waiting for more votes. the summary shows up at {NEED} reasons.</p>
            <div
              role="progressbar"
              aria-label="reasons so far"
              aria-valuemin={0}
              aria-valuemax={NEED}
              aria-valuenow={Math.min(NEED, data.approvedReasonCount)}
              className="h-2 overflow-hidden rounded-pill bg-s3"
            >
              <div className="h-full bg-fg" style={{ width: `${Math.min(100, (data.approvedReasonCount / NEED) * 100)}%` }} />
            </div>
            <p className="text-xs text-fg-3">
              {Math.min(NEED, data.approvedReasonCount)} of {NEED} · {Math.max(0, NEED - data.approvedReasonCount)} to go
            </p>
            {chips.length > 0 && (
              <ul aria-label="reason tags so far" className="flex flex-wrap gap-2">
                {chips.map(([chip, n]) => (
                  <li key={chip} className="rounded-pill bg-s2 px-3 py-1.5 text-sm font-semibold text-fg-1">{chip} · {n}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-card border border-line bg-s1 p-5">
        <h2 className="font-display-jam text-3xl text-fg">get more votes</h2>
        <div className="flex gap-2">
          <label htmlFor="duel-link" className="sr-only">duel link</label>
          <input
            id="duel-link"
            readOnly
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="font-mono-jam min-h-[44px] min-w-0 flex-1 rounded-quiet border border-line bg-s2 px-3 text-xs text-fg"
          />
          <button
            type="button"
            onClick={async () => {
              const ok = await copyText(shareUrl);
              setCopied(ok);
              window.setTimeout(() => setCopied(false), 1600);
            }}
            className="tap-target rounded-quiet border border-line bg-s1 px-4 text-sm font-semibold text-fg hover:bg-s2"
          >
            {copied ? 'copied' : 'copy'}
          </button>
        </div>
        <a
          href={buildWhatsAppShareUrl(shareUrl, 'which line would you run? pick one and tell me why:')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('share_clicked', { channel: 'whatsapp', location: 'maker_results' })}
          className="tap-target inline-flex items-center justify-center rounded-pill bg-jam px-4 py-3 text-sm font-semibold text-on-jam hover:bg-jam-deep"
        >
          send on whatsapp
        </a>
      </div>

      {rewrites.length > 0 && (
        <div className="flex flex-col gap-1 rounded-card border border-line bg-s1 p-5">
          <h2 className="font-display-jam text-3xl text-fg">lines your voters wrote</h2>
          <p className="text-xs text-fg-3">adopt one and that voter gets 10 points.</p>
          <ul className="mt-2 flex flex-col">
            {rewrites.map((r) => (
              <li key={r.id} className="border-t border-line-soft py-3">
                <p className="text-base font-semibold text-fg">{r.text}</p>
                <p className="font-mono-jam mt-1 text-xs text-fg-3">{r.nickname}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {r.adopted ? (
                    <span className="text-sm font-semibold text-fg">adopted · they got 10 points</span>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => act(r.id, 'adopt')}
                      className="tap-target rounded-quiet bg-fg px-4 text-sm font-semibold text-bg disabled:opacity-50"
                    >
                      adopt
                    </button>
                  )}
                  <button type="button" disabled={Boolean(busyId)} onClick={() => act(r.id, 'hide')} className="tap-target text-sm font-semibold text-fg-2 underline underline-offset-4">
                    hide
                  </button>
                  <button type="button" disabled={Boolean(busyId)} onClick={() => act(r.id, 'report')} className="tap-target text-sm font-semibold text-fg-2 underline underline-offset-4">
                    report
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-card bg-s2 p-5">
        <h2 className="font-display-jam text-3xl text-fg">want the full verdict?</h2>
        <p className="text-sm text-fg-1">jammie turns what your crowd said into fresh ideas for your brand, every day.</p>
        <WaitlistLink location="maker_results" toolName={toolName} label="join the jammie waitlist" className="self-start" />
      </div>

      <Link href="/make" className="tap-target inline-flex items-center self-start text-sm font-semibold text-fg-2 underline underline-offset-4">
        make another duel
      </Link>
    </section>
  );
}
