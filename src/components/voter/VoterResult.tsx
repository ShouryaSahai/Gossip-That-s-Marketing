'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { JammieBadge } from '@/components/JammieBadge';
import { WaitlistLink } from '@/components/WaitlistLink';
import { trackEvent } from '@/lib/analytics';
import {
  TASTE_BY_CHIP,
  buildDuelShareUrl,
  buildLinkedInShareUrl,
  buildWhatsAppShareUrl,
} from '@/lib/config';
import type { VoteResultResponse } from '@/lib/contracts';

interface VoterResultProps {
  result: VoteResultResponse;
  referralCode: string;
  toolName: string;
}

export function VoterResult({ result, referralCode, toolName }: VoterResultProps) {
  const [cardError, setCardError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState<string | undefined>(undefined);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCanNativeShare(
      typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    );
  }, []);

  const shareUrl =
    result.shareUrl ||
    buildDuelShareUrl({
      slug: result.slug,
      referralCode,
      baseUrl: origin,
    });

  const tasteMeta = TASTE_BY_CHIP[result.chip];
  const shareText = `i picked a side on jammie duel (${result.tasteType}). which one would you?`;

  function handleWhatsApp() {
    trackEvent('share_clicked', { channel: 'whatsapp', slug: result.slug });
    const url = buildWhatsAppShareUrl(shareUrl, shareText);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleLinkedIn() {
    trackEvent('share_clicked', { channel: 'linkedin', slug: result.slug });
    const url = buildLinkedInShareUrl(shareUrl);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function handleCopy() {
    trackEvent('share_clicked', { channel: 'copy', slug: result.slug });
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  async function handleNativeShare() {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      return;
    }
    trackEvent('share_clicked', { channel: 'native', slug: result.slug });
    try {
      await navigator.share({
        title: 'jammie duel',
        text: shareText,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet.
    }
  }

  return (
    <section
      className="rounded-card border border-line bg-s1 p-5 shadow-lift-2 space-y-5"
      aria-labelledby="result-heading"
    >
      <div className="space-y-1.5">
        <span className="font-mono-jam text-xs text-fg-3">your taste type</span>
        <h1
          id="result-heading"
          className="font-display-jam text-5xl leading-none text-fg"
        >
          {result.tasteType}
        </h1>
        <p className="text-sm text-fg-2">{tasteMeta.tagline}</p>
        <p className="text-sm text-fg-2">
          rarity: <span className="font-semibold text-fg">{result.rarityText}</span>
          {' · '}
          <span className="font-semibold text-jam-ink">
            +{result.pointsEarned} points
          </span>
          {result.totalPoints > result.pointsEarned
            ? ` (${result.totalPoints} total)`
            : ''}
        </p>
        {result.crowdAgreed !== null && (
          <p className="text-sm text-fg-2">
            {result.crowdAgreed
              ? 'the crowd agreed with your pick.'
              : 'you went against the crowd on this one.'}
          </p>
        )}
      </div>

      {/* 1080x1350 share card from /api/card/[voteId] with fallback */}
      <div className="overflow-hidden rounded-inner border border-line bg-s2">
        {!cardError ? (
          <img
            src={result.cardImageUrl}
            alt="your jammie duel share card"
            className="block h-auto w-full object-cover"
            onError={() => setCardError(true)}
          />
        ) : (
          <div className="flex aspect-[4/5] flex-col justify-between bg-s1 p-6">
            <div className="space-y-2">
              <span className="font-mono-jam inline-block rounded-pill bg-s2 px-3 py-1 text-xs text-fg-2">
                jammie duel
              </span>
              <p className="font-display-jam text-4xl leading-none text-fg">
                {result.tasteType}
              </p>
              <p className="text-sm text-fg-2">
                {result.rarityText} · +{result.pointsEarned} points
              </p>
            </div>
            <div className="space-y-3">
              <p className="font-display-jam text-3xl leading-tight text-jam-ink">
                i picked a side. which one would you?
              </p>
              <JammieBadge location="voter_fallback_card" toolName={toolName} />
            </div>
          </div>
        )}
      </div>

      {/* One-tap WhatsApp, LinkedIn, Copy, Native fallback */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handleWhatsApp}
          className="tap-target inline-flex min-h-[48px] w-full items-center justify-center rounded-inner bg-jam px-4 py-3 text-base font-semibold text-on-jam transition-colors hover:bg-jam-deep"
        >
          share on whatsapp
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleLinkedIn}
            className="tap-target inline-flex min-h-[44px] items-center justify-center rounded-inner border border-line bg-s1 px-3 py-2.5 text-sm font-medium text-fg hover:bg-s2"
          >
            share on linkedin
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="tap-target inline-flex min-h-[44px] items-center justify-center rounded-inner border border-line bg-s1 px-3 py-2.5 text-sm font-medium text-fg hover:bg-s2"
          >
            {copied ? 'copied' : 'copy link'}
          </button>
        </div>

        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="tap-target inline-flex min-h-[44px] w-full items-center justify-center rounded-inner border border-line bg-s2 px-4 py-2.5 text-sm font-medium text-fg-2 hover:text-fg"
          >
            more share options
          </button>
        )}

        <input
          type="text"
          readOnly
          value={shareUrl}
          aria-label="share link"
          onFocus={(e) => e.currentTarget.select()}
          className="min-h-[44px] w-full rounded-inner border border-line bg-s2 px-3 py-2 font-mono-jam text-xs text-fg-2"
        />
      </div>

      {/* Loop CTA + Jammie badge + waitlist */}
      <div className="space-y-3 border-t border-line pt-4">
        <Link
          href="/make"
          className="tap-target inline-flex min-h-[48px] w-full items-center justify-center rounded-inner border border-fg bg-s1 px-4 py-3 text-sm font-semibold text-fg hover:bg-s2"
        >
          make your own duel
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <JammieBadge location="voter_result_footer" toolName={toolName} />
          <WaitlistLink
            location="voter_result_footer"
            variant="quiet"
            toolName={toolName}
          />
        </div>

        <p className="text-center text-xs text-fg-3">
          clearing your browser loses your guest id.
        </p>
      </div>
    </section>
  );
}
