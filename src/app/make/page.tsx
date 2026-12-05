import Link from 'next/link';
import { JammieBadge } from '@/components/JammieBadge';
import { JammieLockup } from '@/components/JammieLockup';
import { WaitlistLink } from '@/components/WaitlistLink';
import { DUEL_CATEGORIES, DUEL_LIMITS, getServerToolName } from '@/lib/config';

/**
 * Maker create-duel screen scaffold (PRD section 5.1).
 * Owner: Shambhavi (branch: feat/maker)
 * Replace this scaffold with the form (category + 2-3 lines up to 140 chars),
 * 3-free-duels browser cap, and the two-links copy screen (/d/slug + /r/adminToken).
 */
export default function MakeDuelScaffoldPage() {
  const toolName = getServerToolName();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-feed-w flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="tap-target inline-flex items-center gap-2.5">
          <JammieLockup height={28} />
          <span className="font-mono-jam rounded-pill border border-line bg-s2 px-2.5 py-1 text-xs text-fg-2">
            make
          </span>
        </Link>
        <WaitlistLink location="make_scaffold_header" variant="quiet" toolName={toolName} />
      </header>

      <section className="rounded-card border border-line bg-s1 p-6 shadow-lift-2">
        <span className="font-mono-jam text-xs text-jam-ink">
          feat/maker scaffold · owner: shambhavi
        </span>
        <h1 className="font-display-jam mt-2 text-5xl text-fg">
          two lines, one winner.
        </h1>
        <p className="mt-2 text-sm text-fg-2">
          paste two or three ad lines (max {DUEL_LIMITS.MAX_OPTION_CHARS} chars
          each), pick a category, and share your duel link. first{' '}
          {DUEL_LIMITS.FREE_DUELS_PER_BROWSER} duels per browser are free.
        </p>

        <div className="mt-5">
          <div className="font-mono-jam text-xs text-fg-3">
            categories (from src/lib/config.ts)
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {DUEL_CATEGORIES.map((cat) => (
              <span
                key={cat}
                className="rounded-pill border border-line bg-s2 px-3 py-1.5 text-xs font-medium text-fg-2"
              >
                {cat}
              </span>
            ))}
          </div>
        </div>

        <p className="mt-5 rounded-inner border border-line-soft bg-s2 p-3 text-xs text-fg-2">
          todo (feat/maker): wire POST /api/duels, show public /d/[slug] and
          private /r/[adminToken] links with one-tap copy, and fire
          duel_created analytics event.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/r/demo"
            className="tap-target inline-flex items-center justify-center rounded-pill bg-jam px-5 py-3 text-sm font-semibold text-on-jam shadow-lift-1 hover:bg-jam-deep"
          >
            preview sample results →
          </Link>
          <Link
            href="/d/demo"
            className="tap-target inline-flex items-center justify-center rounded-quiet border border-line bg-s2 px-5 py-3 text-sm font-semibold text-fg hover:bg-s3"
          >
            preview sample duel
          </Link>
        </div>
      </section>

      <footer className="mt-auto flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
        <JammieBadge location="make_scaffold_footer" toolName={toolName} />
        <WaitlistLink location="make_scaffold_cta" toolName={toolName} />
      </footer>
    </main>
  );
}
