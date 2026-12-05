import Link from 'next/link';
import { JammieBadge } from '@/components/JammieBadge';
import { JammieLockup } from '@/components/JammieLockup';
import { WaitlistLink } from '@/components/WaitlistLink';
import { getServerToolName } from '@/lib/config';

export default function HomePage() {
  const toolName = getServerToolName();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-feed-w flex-col gap-6 px-4 py-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <JammieLockup height={28} />
          <span className="font-mono-jam rounded-pill border border-line bg-s2 px-2.5 py-1 text-xs text-fg-2">
            duel
          </span>
        </div>
        <WaitlistLink
          location="home_header"
          variant="quiet"
          toolName={toolName}
        />
      </header>

      {/* Hero Card */}
      <section className="rounded-card border border-line bg-s1 p-6 shadow-lift-2">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-3">
            <span className="font-mono-jam text-xs text-jam-ink">
              free web toy · no sign-up
            </span>
            <h1 className="font-display-jam text-5xl text-fg sm:text-6xl">
              two lines, one winner.
            </h1>
            <p className="text-base leading-relaxed text-fg-2">
              paste two versions of an ad line, send the link, and see what
              people pick in under 30 seconds. every voter gets their ad taste
              type and a share card.
            </p>
          </div>
          <img
            src="/jammie/mascot/strawberry-happy.png"
            alt="jammie mascot"
            width={72}
            height={72}
            className="h-16 w-16 shrink-0 object-contain"
          />
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/make"
            prefetch={false}
            className="tap-target inline-flex flex-1 items-center justify-center rounded-pill bg-jam px-5 py-3 text-sm font-semibold text-on-jam shadow-lift-1 transition-colors hover:bg-jam-deep"
          >
            create a duel (maker)
          </Link>
          <Link
            href="/d/demo"
            prefetch={false}
            className="tap-target inline-flex flex-1 items-center justify-center rounded-quiet border border-line bg-s2 px-5 py-3 text-sm font-semibold text-fg transition-colors hover:bg-s3"
          >
            try sample duel (voter)
          </Link>
        </div>
      </section>

      {/* Core Preview Strip (feat/core verification) */}
      <section className="rounded-card border border-line bg-s2 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-fg">
            core image routes ready
          </h2>
          <span className="font-mono-jam text-xs text-fg-3">
            {toolName}
          </span>
        </div>
        <p className="mt-1 text-sm text-fg-2">
          live png routes built on jammie design tokens for whatsapp and
          linkedin sharing.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <a
            href="/api/og/demo"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col gap-2 rounded-inner border border-line bg-s1 p-3 shadow-lift-1"
          >
            <span className="font-mono-jam text-xs text-fg-2">
              /api/og/demo (1200×630)
            </span>
            <img
              src="/api/og/demo"
              alt="sample link preview"
              className="w-full rounded-ctl border border-line-soft object-cover"
            />
          </a>

          <a
            href="/api/card/demo"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col gap-2 rounded-inner border border-line bg-s1 p-3 shadow-lift-1"
          >
            <span className="font-mono-jam text-xs text-fg-2">
              /api/card/demo (1080×1350)
            </span>
            <img
              src="/api/card/demo"
              alt="sample share card"
              className="mx-auto max-h-56 w-auto rounded-ctl border border-line-soft object-contain"
            />
          </a>
        </div>
      </section>

      {/* Footer with Jammie Badge + Waitlist */}
      <footer className="mt-auto flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
        <JammieBadge location="home_footer" toolName={toolName} />
        <WaitlistLink location="home_footer_cta" toolName={toolName} />
      </footer>
    </main>
  );
}
