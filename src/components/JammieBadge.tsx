'use client';

import { JammieLockup } from '@/components/JammieLockup';
import { trackEvent } from '@/lib/analytics';
import { getJammieWaitlistUrl, TOOL_NAME } from '@/lib/config';

export interface JammieBadgeProps {
  location?: string;
  toolName?: string;
  className?: string;
}

export function JammieBadge({
  location = 'badge',
  toolName = TOOL_NAME,
  className = '',
}: JammieBadgeProps) {
  const href = getJammieWaitlistUrl(toolName);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent('waitlist_clicked', { location, tool_name: toolName })}
      className={`tap-target inline-flex items-center gap-3 rounded-inner border border-line bg-s1 px-4 py-2.5 text-sm text-fg-2 shadow-lift-1 transition-opacity hover:opacity-90 ${className}`}
      aria-label="made with jammie — open jammie waitlist"
    >
      <JammieLockup height={24} />
      <span className="h-4 w-px bg-line" aria-hidden="true" />
      <span className="font-mono-jam text-xs text-fg-2">
        ai teammate for brands
      </span>
    </a>
  );
}
