import type { Metadata } from 'next';
import Link from 'next/link';
import { JammieBadge } from '@/components/JammieBadge';
import { JammieLockup } from '@/components/JammieLockup';
import { WaitlistLink } from '@/components/WaitlistLink';
import { DUEL_LIMITS, getServerToolName } from '@/lib/config';
import { MOCK_DUEL_RESULTS } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: 'duel results — jammie duel',
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Maker private results screen scaffold (PRD section 5.1 & 5.4).
 * Owner: Shambhavi (branch: feat/maker)
 * Replace this scaffold with live vote split, waiting state under 5 approved reasons,
 * cached AI top reason + themes + blended suggestion, P1 adopt/hide/report controls,
 * and the Jammie waitlist conversion CTA.
 */
export default async function MakerResultsScaffoldPage({
  params,
}: {
  params: Promise<{ adminToken: string }>;
}) {
  const { adminToken } = await params;
  const toolName = getServerToolName();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-feed-w flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="tap-target inline-flex items-center gap-2.5">
          <JammieLockup height={28} />
          <span className="font-mono-jam rounded-pill border border-line bg-s2 px-2.5 py-1 text-xs text-fg-2">
            results
          </span>
        </Link>
        <WaitlistLink location="results_scaffold_header" variant="quiet" toolName={toolName} />
      </header>

      <section className="rounded-card border border-line bg-s1 p-6 shadow-lift-2">
        <span className="font-mono-jam text-xs text-jam-ink">
          feat/maker scaffold · owner: shambhavi
        </span>
        <h1 className="font-display-jam mt-2 text-5xl text-fg">
          live duel verdict.
        </h1>
        <p className="mt-2 text-sm text-fg-2">
          token: <span className="font-mono-jam text-fg">{adminToken}</span> ·{' '}
          {MOCK_DUEL_RESULTS.totalVotes} mock votes ({MOCK_DUEL_RESULTS.approvedReasonCount}/
          {DUEL_LIMITS.SUMMARY_MIN_REASONS} reasons needed for summary)
        </p>

        <div className="mt-5 flex flex-col gap-3">
          {MOCK_DUEL_RESULTS.breakdown.map((row) => (
            <div
              key={row.choice}
              className="rounded-inner border border-line bg-s2 p-4"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono-jam text-fg-3">line {row.choice}</span>
                <span className="font-mono-jam font-semibold text-jam-ink">
                  {row.percent}% ({row.votes})
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-fg">{row.label}</p>
            </div>
          ))}
        </div>

        <p className="mt-5 rounded-inner border border-line-soft bg-s2 p-3 text-xs text-fg-2">
          todo (feat/maker): fetch GET /api/results/{adminToken}, show waiting
          progress under {DUEL_LIMITS.SUMMARY_MIN_REASONS} reasons, display AI
          top_reason / themes / suggestion, and highlight waitlist conversion.
        </p>
      </section>

      <footer className="mt-auto flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
        <JammieBadge location="results_scaffold_footer" toolName={toolName} />
        <WaitlistLink location="results_scaffold_cta" toolName={toolName} />
      </footer>
    </main>
  );
}
