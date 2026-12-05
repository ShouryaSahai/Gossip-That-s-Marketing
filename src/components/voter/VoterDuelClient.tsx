'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { JammieBadge } from '@/components/JammieBadge';
import { JammieLockup } from '@/components/JammieLockup';
import { WaitlistLink } from '@/components/WaitlistLink';
import { detectShareArrival, trackEvent } from '@/lib/analytics';
import {
  DUEL_LIMITS,
  REASON_CHIPS,
  TASTE_BY_CHIP,
  type ReasonChipKey,
} from '@/lib/config';
import type {
  DuelChoice,
  PublicDuelResponse,
  SubmitVoteRequest,
  VoteResultResponse,
} from '@/lib/contracts';
import {
  buildMockVoteResult,
  getOrCreateGuest,
  validateReasonClient,
} from '@/lib/voter';
import { VoterResult } from './VoterResult';

interface VoterDuelClientProps {
  initialDuel: PublicDuelResponse;
  toolName: string;
}

export function VoterDuelClient({
  initialDuel,
  toolName,
}: VoterDuelClientProps) {
  const [duel, setDuel] = useState<PublicDuelResponse>(initialDuel);
  const [choice, setChoice] = useState<DuelChoice | null>(null);
  const [chip, setChip] = useState<ReasonChipKey | null>(null);
  const [reason, setReason] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<VoteResultResponse | null>(null);
  const [guest, setGuest] = useState<{ guestId: string; referralCode: string }>({
    guestId: '',
    referralCode: '',
  });
  const [refCode, setRefCode] = useState<string | null>(null);

  useEffect(() => {
    setGuest(getOrCreateGuest());
    const arrival = detectShareArrival();
    if (arrival.isSharedVisit) {
      trackEvent('share_landing', { slug: initialDuel.slug });
    }
    if (arrival.refCode) {
      setRefCode(arrival.refCode);
    }

    // Hydrate from live API if wired; keep mock duel otherwise.
    let cancelled = false;
    fetch(`/api/duels/${encodeURIComponent(initialDuel.slug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && data.optionA && data.optionB) {
          setDuel(data as PublicDuelResponse);
        }
      })
      .catch(() => {
        // Stay on initialDuel fallback.
      });

    return () => {
      cancelled = true;
    };
  }, [initialDuel.slug]);

  const validation = useMemo(() => validateReasonClient(reason), [reason]);

  const options: { key: DuelChoice; label: string; text: string }[] = [
    { key: 'a', label: 'option a', text: duel.optionA },
    { key: 'b', label: 'option b', text: duel.optionB },
  ];
  if (duel.optionC) {
    options.push({ key: 'c', label: 'option c', text: duel.optionC });
  }

  function handleChipSelect(nextChip: ReasonChipKey) {
    setChip(nextChip);
    const starter = TASTE_BY_CHIP[nextChip].starterSentence;
    const isExistingStarter = REASON_CHIPS.some(
      (key) => TASTE_BY_CHIP[key].starterSentence.trim() === reason.trim()
    );
    if (!reason.trim() || isExistingStarter) {
      setReason(starter);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!choice || !chip || !validation.ok || submitting) return;

    setSubmitting(true);
    setSubmitError(null);
    trackEvent('vote_submitted', { slug: duel.slug, choice, chip });

    const payload: SubmitVoteRequest = {
      slug: duel.slug,
      guestId: guest.guestId,
      choice,
      chip,
      reason: reason.trim(),
      refCode,
    };

    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = (await res.json()) as VoteResultResponse;
        trackEvent('result_made', { slug: duel.slug, taste: data.tasteType });
        setResult(data);
        return;
      }

      if (res.status === 404 || res.status >= 500) {
        const mock = buildMockVoteResult({
          slug: duel.slug,
          choice,
          chip,
          referralCode: guest.referralCode,
          origin:
            typeof window !== 'undefined' ? window.location.origin : undefined,
        });
        trackEvent('result_made', {
          slug: duel.slug,
          taste: mock.tasteType,
          mode: 'mock',
        });
        setResult(mock);
        return;
      }

      const errBody = await res.json().catch(() => null);
      setSubmitError(
        (errBody && typeof errBody.error === 'string' && errBody.error) ||
          'could not save your vote — check your reason and try again.'
      );
    } catch {
      const mock = buildMockVoteResult({
        slug: duel.slug,
        choice,
        chip,
        referralCode: guest.referralCode,
        origin:
          typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      trackEvent('result_made', {
        slug: duel.slug,
        taste: mock.tasteType,
        mode: 'mock',
      });
      setResult(mock);
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit = Boolean(choice && chip && validation.ok && !submitting);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-feed-w flex-col gap-5 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="tap-target inline-flex items-center gap-2.5">
          <JammieLockup height={28} />
          <span className="font-mono-jam rounded-pill border border-line bg-s2 px-2.5 py-1 text-xs text-fg-2">
            {duel.category}
          </span>
        </Link>
        <WaitlistLink
          location="voter_header"
          variant="quiet"
          toolName={toolName}
        />
      </header>

      {result ? (
        <VoterResult
          result={result}
          referralCode={guest.referralCode}
          toolName={toolName}
        />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-card border border-line bg-s1 p-5 shadow-lift-2 space-y-6"
          noValidate
        >
          <div className="space-y-1.5">
            <h1 className="font-display-jam text-5xl leading-none text-fg">
              two lines, one winner.
            </h1>
            <p className="text-sm text-fg-2">
              pick the ad line you would run, then tell us why in 20 to 30 words.
            </p>
          </div>

          {/* 1. Option buttons A / B / C */}
          <fieldset className="space-y-2.5">
            <legend className="font-mono-jam text-xs text-fg-3">
              1. pick one line
            </legend>
            <div className="space-y-2.5">
              {options.map((opt) => {
                const selected = choice === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setChoice(opt.key)}
                    aria-pressed={selected}
                    className={`tap-target flex min-h-[56px] w-full flex-col items-start gap-1 rounded-inner border p-4 text-left transition-colors ${
                      selected
                        ? 'border-jam bg-jam-bg'
                        : 'border-line bg-s2 hover:bg-s3'
                    }`}
                  >
                    <span
                      className={`font-mono-jam text-xs ${
                        selected ? 'text-jam-ink' : 'text-fg-3'
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span className="text-base font-medium leading-snug text-fg">
                      {opt.text}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Reason chips */}
          <fieldset className="space-y-2.5">
            <legend className="font-mono-jam text-xs text-fg-3">
              2. what made it win?
            </legend>
            <div className="flex flex-wrap gap-2">
              {REASON_CHIPS.map((key) => {
                const selected = chip === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleChipSelect(key)}
                    aria-pressed={selected}
                    className={`tap-target inline-flex min-h-[44px] items-center rounded-pill border px-4 py-2 text-sm font-medium transition-colors ${
                      selected
                        ? 'border-fg bg-fg text-on-ink'
                        : 'border-line bg-s2 text-fg-1 hover:bg-s3'
                    }`}
                  >
                    {key}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 3. Reason box with live 20-30 word counter */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="reason-input"
                className="font-mono-jam text-xs text-fg-3"
              >
                3. your reason ({DUEL_LIMITS.MIN_REASON_WORDS}–
                {DUEL_LIMITS.MAX_REASON_WORDS} words)
              </label>
              <span
                aria-live="polite"
                className={`font-mono-jam text-xs ${
                  validation.wordCount >= DUEL_LIMITS.MIN_REASON_WORDS &&
                  validation.wordCount <= DUEL_LIMITS.MAX_REASON_WORDS
                    ? 'text-t-green'
                    : validation.wordCount > DUEL_LIMITS.MAX_REASON_WORDS
                      ? 'text-jam-ink'
                      : 'text-fg-3'
                }`}
              >
                {validation.wordCount} / {DUEL_LIMITS.MIN_REASON_WORDS}–
                {DUEL_LIMITS.MAX_REASON_WORDS} words
              </span>
            </div>

            <textarea
              id="reason-input"
              rows={4}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (!reasonTouched) setReasonTouched(true);
              }}
              onBlur={() => setReasonTouched(true)}
              placeholder="tap a chip above or write why this line wins in 20 to 30 words..."
              className="w-full rounded-inner border border-line bg-s1 p-3.5 text-base leading-relaxed text-fg placeholder:text-fg-3 focus:border-fg focus:outline-none"
            />

            {reasonTouched && !validation.ok && validation.error && (
              <p role="status" className="text-xs text-jam-ink">
                {validation.error}
              </p>
            )}
          </div>

          {submitError && (
            <p role="alert" className="text-sm text-jam-ink">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className={`tap-target inline-flex min-h-[48px] w-full items-center justify-center rounded-inner px-5 py-3 text-base font-semibold transition-colors ${
              canSubmit
                ? 'bg-jam text-on-jam hover:bg-jam-deep'
                : 'cursor-not-allowed bg-s3 text-fg-3'
            }`}
          >
            {submitting ? 'checking your vote...' : 'lock in my vote'}
          </button>
        </form>
      )}

      {!result && (
        <footer className="mt-auto flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
          <JammieBadge location="voter_footer" toolName={toolName} />
          <Link
            href="/make"
            className="tap-target inline-flex items-center text-sm font-semibold text-jam-ink hover:underline"
          >
            make your own duel →
          </Link>
        </footer>
      )}
    </main>
  );
}
