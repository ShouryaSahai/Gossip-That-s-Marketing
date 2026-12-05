import type { Metadata } from 'next';
import Link from 'next/link';
import { JammieBadge } from '@/components/JammieBadge';
import { JammieLockup } from '@/components/JammieLockup';
import { MakerResults } from '@/components/maker/MakerResults';
import { getServerToolName } from '@/lib/config';

export const metadata: Metadata = {
  title: 'duel results — jammie duel',
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Maker private results screen (PRD sections 5.1 & 5.4).
 * Owner: Shambhavi (branch: feat/maker)
 */
export default async function MakerResultsPage({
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
          <span className="font-mono-jam rounded-pill border border-line bg-s2 px-2.5 py-1 text-xs text-fg-2">results</span>
        </Link>
        <span className="font-mono-jam text-xs text-fg-3">only you can see this</span>
      </header>

      <MakerResults adminToken={adminToken} toolName={toolName} />

      <footer className="mt-auto flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
        <JammieBadge location="results_footer" toolName={toolName} />
      </footer>
    </main>
  );
}
