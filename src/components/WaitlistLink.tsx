'use client';

import { trackEvent } from '@/lib/analytics';
import { getJammieWaitlistUrl, TOOL_NAME } from '@/lib/config';

export interface WaitlistLinkProps {
  location?: string;
  label?: string;
  variant?: 'primary' | 'quiet';
  toolName?: string;
  className?: string;
}

export function WaitlistLink({
  location = 'cta',
  label = 'join the waitlist',
  variant = 'primary',
  toolName = TOOL_NAME,
  className = '',
}: WaitlistLinkProps) {
  const href = getJammieWaitlistUrl(toolName);

  const variantClasses =
    variant === 'primary'
      ? 'rounded-pill bg-jam text-on-jam hover:bg-jam-deep shadow-lift-1 px-6 py-3 font-semibold'
      : 'rounded-quiet border border-line bg-s1 text-jam-ink hover:bg-s2 px-4 py-2.5 font-semibold';

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent('waitlist_clicked', { location, tool_name: toolName })}
      className={`tap-target inline-flex items-center justify-center gap-2 text-sm transition-colors ${variantClasses} ${className}`}
    >
      <span>{label}</span>
      <span aria-hidden="true">→</span>
    </a>
  );
}
