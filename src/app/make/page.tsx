import Link from 'next/link';
import { JammieBadge } from '@/components/JammieBadge';
import { JammieLockup } from '@/components/JammieLockup';
import { WaitlistLink } from '@/components/WaitlistLink';
import { MakeDuelForm } from '@/components/maker/MakeDuelForm';
import { getServerToolName } from '@/lib/config';

/**
 * Maker create-duel screen (PRD section 5.1).
 * Owner: Shambhavi (branch: feat/maker)
 */
export default function MakeDuelPage() {
  const toolName = getServerToolName();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-feed-w flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="tap-target inline-flex items-center gap-2.5">
          <JammieLockup height={28} />
          <span className="font-mono-jam rounded-pill border border-line bg-s2 px-2.5 py-1 text-xs text-fg-2">make</span>
        </Link>
        <WaitlistLink location="make_header" variant="quiet" toolName={toolName} />
      </header>

      <MakeDuelForm toolName={toolName} />

      <footer className="mt-auto flex flex-col items-start justify-between gap-4 border-t border-line pt-5 sm:flex-row sm:items-center">
        <JammieBadge location="make_footer" toolName={toolName} />
      </footer>
    </main>
  );
}
