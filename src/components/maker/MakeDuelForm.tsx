'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { WaitlistLink } from '@/components/WaitlistLink';
import { trackEvent } from '@/lib/analytics';
import {
  DUEL_CATEGORIES,
  DUEL_LIMITS,
  buildDuelShareUrl,
  buildLinkedInShareUrl,
  buildWhatsAppShareUrl,
} from '@/lib/config';
import type { ApiErrorResponse, CreateDuelRequest, CreateDuelResponse, DuelCategory } from '@/lib/contracts';
import { MAKER_EXAMPLES, copyText, saveDuel, savedDuels, type SavedDuel } from '@/lib/maker';

const MAX = DUEL_LIMITS.MAX_OPTION_CHARS;
const FREE = DUEL_LIMITS.FREE_DUELS_PER_BROWSER;

type Made = CreateDuelResponse & { firstLine: string; preview?: boolean };

/**
 * Maker create-duel flow (PRD 5.1): category + 2 or 3 lines, then the two links.
 * Owner: Shambhavi (feat/maker).
 */
export function MakeDuelForm({ toolName }: { toolName: string }) {
  const [category, setCategory] = useState<DuelCategory | ''>('');
  const [lines, setLines] = useState(['', '', '']);
  const [showC, setShowC] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [made, setMade] = useState<Made | null>(null);
  const [mine, setMine] = useState<SavedDuel[]>([]);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    setMine(savedDuels());
  }, []);

  const used = mine.length;
  const atLimit = used >= FREE;

  function setLine(i: number, value: string) {
    setLines((prev) => prev.map((l, j) => (j === i ? value : l)));
    setError('');
  }

  function fail(message: string) {
    setError(message);
    window.setTimeout(() => errorRef.current?.focus(), 0);
  }

  function useExample() {
    const e = MAKER_EXAMPLES[Math.floor(Math.random() * MAKER_EXAMPLES.length)];
    setCategory(e.category);
    setLines([e.a, e.b, '']);
    setShowC(false);
    setError('');
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const [a, b, c] = lines.map((l) => l.trim());
    if (atLimit) return fail(`you've made your ${FREE} free duels on this browser.`);
    if (!category) return fail('pick what it is for first.');
    if (!a || !b) return fail('add at least two lines.');
    if ([a, b, showC ? c : ''].some((l) => l.length > MAX)) return fail(`keep each line to ${MAX} characters.`);
    const all = [a, b, showC ? c : ''].filter(Boolean).map((l) => l.toLowerCase());
    if (new Set(all).size !== all.length) return fail('two of your lines are the same. change one.');

    const payload: CreateDuelRequest = { category, optionA: a, optionB: b, optionC: showC && c ? c : null };
    setBusy(true);
    let result: Made | null = null;
    try {
      const res = await fetch('/api/duels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<CreateDuelResponse> & Partial<ApiErrorResponse>;
      if (res.ok && data.slug && data.adminToken) {
        result = {
          slug: data.slug,
          adminToken: data.adminToken,
          publicUrl: data.publicUrl || buildDuelShareUrl({ slug: data.slug, baseUrl: window.location.origin }),
          resultsUrl: data.resultsUrl || `${window.location.origin}/r/${data.adminToken}`,
          firstLine: a,
        };
      } else if (res.status === 501) {
        // feat/api is not merged yet: show the screen with the demo duel so the flow can be tried
        result = {
          slug: 'demo',
          adminToken: 'demo',
          publicUrl: buildDuelShareUrl({ slug: 'demo', baseUrl: window.location.origin }),
          resultsUrl: `${window.location.origin}/r/demo`,
          firstLine: a,
          preview: true,
        };
      } else if (res.status === 429) {
        fail(data.error || "that's a lot of duels at once. give it a few minutes.");
      } else {
        fail(data.error || 'something jammed on our side. try again.');
      }
    } catch {
      fail("you're offline or we are. try again in a moment.");
    } finally {
      setBusy(false);
    }
    if (!result) return;
    if (!result.preview) {
      setMine(saveDuel({ slug: result.slug, adminToken: result.adminToken, firstLine: a, createdAt: new Date().toISOString() }));
    }
    trackEvent('duel_created', { category, lines: payload.optionC ? 3 : 2, preview: Boolean(result.preview) });
    setMade(result);
    window.scrollTo({ top: 0 });
  }

  if (made) {
    return <TwoLinks made={made} toolName={toolName} onAnother={() => { setMade(null); setLines(['', '', '']); setCategory(''); setShowC(false); }} />;
  }

  return (
    <section aria-labelledby="make-title" className="flex flex-col gap-6">
      <div>
        <h1 id="make-title" className="font-display-jam text-6xl text-fg">two lines, one winner.</h1>
        <p className="mt-3 text-base leading-relaxed text-fg-2">
          paste two versions of an ad line. your friends pick one and tell you why. no sign-up.
        </p>
      </div>

      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-fg">what&apos;s it for?</legend>
          <div role="radiogroup" aria-label="category" className="flex flex-wrap gap-2">
            {DUEL_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={category === c}
                onClick={() => { setCategory(c); setError(''); }}
                className={`tap-target rounded-pill border px-4 py-2 text-sm font-semibold transition-colors ${
                  category === c ? 'border-fg bg-fg text-bg' : 'border-line bg-s1 text-fg hover:bg-s2'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </fieldset>

        {[0, 1, 2].slice(0, showC ? 3 : 2).map((i) => {
          const over = lines[i].length > MAX;
          return (
            <label key={i} className="flex flex-col gap-1.5">
              <span className="flex items-baseline justify-between text-sm font-semibold text-fg">
                line {'abc'[i]}
                {i === 2 && <span className="font-normal text-fg-3"> (optional)</span>}
                <span className={`font-mono-jam ml-auto text-xs ${over ? 'text-jam-ink' : 'text-fg-3'}`}>
                  {lines[i].length}/{MAX}
                </span>
              </span>
              <textarea
                value={lines[i]}
                rows={2}
                maxLength={MAX + 20}
                aria-invalid={over}
                placeholder={i === 0 ? 'e.g. strong chai. no excuses.' : i === 1 ? 'e.g. the chai your grandmother would approve of.' : 'a third version'}
                onChange={(e) => setLine(i, e.target.value)}
                className={`min-h-[64px] w-full resize-y rounded-quiet border bg-s1 px-3.5 py-3 text-base text-fg placeholder:text-fg-3 focus:border-fg focus:outline-none focus:ring-4 focus:ring-focus ${
                  over ? 'border-jam-ink' : 'border-line'
                }`}
              />
            </label>
          );
        })}

        {!showC && (
          <button type="button" onClick={() => setShowC(true)} className="tap-target self-start text-sm font-semibold text-fg-2 underline underline-offset-4">
            + add a third line
          </button>
        )}

        {error && (
          <p ref={errorRef} tabIndex={-1} role="alert" className="text-sm font-semibold text-jam-ink">
            {error}
          </p>
        )}

        {atLimit ? (
          <div className="rounded-inner bg-s2 p-4 text-sm text-fg-1">
            <p>you&apos;ve made your {FREE} free duels on this browser. join the jammie waitlist and we&apos;ll open more for you.</p>
            <WaitlistLink location="maker_free_limit" toolName={toolName} className="mt-3" />
          </div>
        ) : (
          <button
            type="submit"
            disabled={busy}
            className="tap-target inline-flex w-full items-center justify-center rounded-pill bg-jam px-5 py-3.5 text-base font-semibold text-on-jam shadow-lift-1 transition-colors hover:bg-jam-deep disabled:opacity-50"
          >
            {busy ? 'checking your lines…' : 'make my duel'}
          </button>
        )}
        <button type="button" onClick={useExample} className="tap-target self-start text-sm font-semibold text-fg-2 underline underline-offset-4">
          no lines handy? try an example
        </button>
        <p className="text-xs text-fg-3">
          made-up brand names only. {Math.max(0, FREE - used)} of {FREE} free duels left on this browser.
        </p>
      </form>

      {mine.length > 0 && (
        <section aria-labelledby="mine-title" className="rounded-card bg-s2 p-5">
          <h2 id="mine-title" className="font-display-jam text-3xl text-fg">your duels on this phone</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {mine.map((d) => (
              <li key={d.adminToken} className="flex items-center justify-between gap-3">
                <span className="min-w-0 flex-1 truncate text-sm text-fg-1">{d.firstLine}</span>
                <Link href={`/r/${d.adminToken}`} className="tap-target inline-flex items-center rounded-quiet border border-line bg-s1 px-3 text-sm font-semibold text-fg hover:bg-s3">
                  results
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}

function TwoLinks({ made, toolName, onAnother }: { made: Made; toolName: string; onAnother: () => void }) {
  const [copied, setCopied] = useState('');
  const message = 'which line would you run? pick one and tell me why:';

  async function copy(text: string, which: string) {
    const ok = await copyText(text);
    setCopied(ok ? which : 'failed');
    window.setTimeout(() => setCopied(''), 1600);
  }

  return (
    <section aria-labelledby="made-title" className="flex flex-col gap-5">
      <div>
        <h1 id="made-title" className="font-display-jam text-6xl text-fg">your duel is live.</h1>
        <p className="mt-3 text-base leading-relaxed text-fg-2">
          send the first link to friends and customers. keep the second one to yourself.
        </p>
      </div>

      {made.preview && (
        <p className="rounded-inner border border-line bg-s2 p-3 text-sm text-fg-1">
          preview: saving duels isn&apos;t switched on yet, so these links open the sample duel.
        </p>
      )}

      <LinkCard
        label="for voters"
        title="the duel link"
        url={made.publicUrl}
        copied={copied === 'duel'}
        onCopy={() => copy(made.publicUrl, 'duel')}
      >
        <div className="grid grid-cols-2 gap-2">
          <a
            href={buildWhatsAppShareUrl(made.publicUrl, message)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('share_clicked', { channel: 'whatsapp', location: 'maker_links' })}
            className="tap-target inline-flex items-center justify-center rounded-pill bg-jam px-4 py-3 text-sm font-semibold text-on-jam hover:bg-jam-deep"
          >
            whatsapp
          </a>
          <a
            href={buildLinkedInShareUrl(made.publicUrl)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('share_clicked', { channel: 'linkedin', location: 'maker_links' })}
            className="tap-target inline-flex items-center justify-center rounded-quiet border border-line bg-s1 px-4 py-3 text-sm font-semibold text-fg hover:bg-s2"
          >
            linkedin
          </a>
        </div>
      </LinkCard>

      <LinkCard
        label="only for you"
        title="your results link"
        url={made.resultsUrl}
        copied={copied === 'results'}
        onCopy={() => copy(made.resultsUrl, 'results')}
      >
        <p className="text-xs text-fg-3">anyone with this link sees your votes, so don&apos;t share it. it&apos;s saved on this phone too.</p>
        <Link
          href={`/r/${made.adminToken}`}
          className="tap-target inline-flex w-full items-center justify-center rounded-quiet bg-fg px-4 py-3 text-sm font-semibold text-bg"
        >
          see live results
        </Link>
      </LinkCard>

      <button type="button" onClick={onAnother} className="tap-target self-start text-sm font-semibold text-fg-2 underline underline-offset-4">
        make another duel
      </button>
      <p role="status" aria-live="polite" className="sr-only">
        {copied === 'failed' ? 'could not copy, press and hold the link instead' : copied ? 'link copied' : ''}
      </p>
      <WaitlistLink location="maker_links" toolName={toolName} variant="quiet" className="self-start" />
    </section>
  );
}

function LinkCard({
  label,
  title,
  url,
  copied,
  onCopy,
  children,
}: {
  label: string;
  title: string;
  url: string;
  copied: boolean;
  onCopy: () => void;
  children: React.ReactNode;
}) {
  const id = title.replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-3 rounded-card border border-line bg-s1 p-5 shadow-lift-1">
      <div>
        <span className="font-mono-jam text-xs text-fg-3">{label}</span>
        <h2 className="font-display-jam mt-1 text-3xl text-fg">{title}</h2>
      </div>
      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">{title}</label>
        <input
          id={id}
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="font-mono-jam min-h-[44px] min-w-0 flex-1 rounded-quiet border border-line bg-s2 px-3 text-xs text-fg"
        />
        <button
          type="button"
          onClick={onCopy}
          className="tap-target rounded-quiet border border-line bg-s1 px-4 text-sm font-semibold text-fg hover:bg-s2"
        >
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      {children}
    </div>
  );
}
