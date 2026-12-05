import type { Metadata } from 'next';
import Link from 'next/link';
import { JammieBadge } from '@/components/JammieBadge';
import { JammieLockup } from '@/components/JammieLockup';
import { WaitlistLink } from '@/components/WaitlistLink';
import { REASON_CHIPS, getServerToolName } from '@/lib/config';
import { MOCK_PUBLIC_DUEL } from '@/lib/mock-data';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const safeSlug = encodeURIComponent(slug);

  return {
    title: 'pick a side — jammie duel',
    description: 'vote on two ad lines in 30 seconds and get your taste type. no sign-up.',
    openGraph: {
      title: 'two lines, one winner.',
      description: 'vote on two ad lines in 30 seconds and get your taste type.',
      images: [
        {
          url: `/api/og/${safeSlug}`,
          width: 1200,
          height: 630,
          alt: 'jammie duel — two lines, one winner.',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'two lines, one winner.',
      description: 'vote on two ad lines in 30 seconds and get your taste type.',
      images: [`/api/og/${safeSlug}`],
    },
  };
}

/**
 * Voter duel screen scaffold (PRD section 5.2 & 5.3).
 * Owner: Shourya (branch: feat/voter)
 * Replace this scaffold with the 3-tap voter flow, 20-30 word counter,
 * result screen, and WhatsApp / LinkedIn one-tap share buttons.
 */
export default async function VoterDuelScaffoldPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const toolName = getServerToolName();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-feed-w flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="tap-target inline-flex items-center gap-2.5">
          <JammieLockup height={28} />
          <span className="font-mono-jam rounded-pill border border-line bg-s2 px-2.5 py-1 text-xs text-fg-2">
            duel / {slug}
          </span>
        </Link>
        <WaitlistLink location="voter_scaffold_header" variant="quiet" toolName={toolName} />
      </header>

      <section className="rounded-card border border-line bg-s1 p-6 shadow-lift-2">
        <span className="font-mono-jam text-xs text-jam-ink">
          feat/voter scaffold · owner: shourya
        </span>
        <h1 className="font-display-jam mt-2 text-5xl text-fg">
          which line wins?
        </h1>
        <p className="mt-2 text-sm text-fg-2">
          duel slug: <span className="font-mono-jam text-fg">{slug}</span> · mock
          preview ready for voter flow wiring.
        </p>

        {/* Option cards placeholder */}
        <div className="mt-5 flex flex-col gap-3">
          <div className="rounded-inner border border-line bg-s2 p-4">
            <div className="font-mono-jam text-xs text-fg-3">line a</div>
            <p className="mt-1 text-base font-medium text-fg">
              {MOCK_PUBLIC_DUEL.optionA}
            </p>
          </div>
          <div className="rounded-inner border border-line bg-s2 p-4">
            <div className="font-mono-jam text-xs text-fg-3">line b</div>
            <p className="mt-1 text-base font-medium text-fg">
              {MOCK_PUBLIC_DUEL.optionB}
            </p>
          </div>
        </div>

        {/* Reason chips placeholder */}
        <div className="mt-5">
          <div className="font-mono-jam text-xs text-fg-3">
            reason chips (from src/lib/config.ts)
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {REASON_CHIPS.map((chip) => (
              <span
                key={chip}
                className="rounded-pill border border-line bg-s2 px-3 py-1.5 text-xs font-medium text-fg-2"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        <p className="mt-5 rounded-inner border border-line-soft bg-s2 p-3 text-xs text-fg-2">
          todo (feat/voter): connect GET /api/duels/{slug} + POST /api/votes,
          enforce 20–30 words live counter, render result screen with
          /api/card/[voteId], and fire result_made + share_clicked events.
        </p>
      </section>

      <footer className="mt-auto flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
        <JammieBadge location="voter_scaffold_footer" toolName={toolName} />
        <Link
          href="/make"
          className="tap-target inline-flex items-center text-sm font-semibold text-jam-ink hover:underline"
        >
          make your own duel →
        </Link>
      </footer>
    </main>
  );
}
