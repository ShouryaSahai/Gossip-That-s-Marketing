import { TOOL_NAME } from './config';

/**
 * Analytics events required by PRD section 5.9:
 * - Core required: result_made, share_clicked, waitlist_clicked
 * - Team events: duel_created, vote_submitted, share_landing
 */
export type AnalyticsEventName =
  | 'result_made'
  | 'share_clicked'
  | 'waitlist_clicked'
  | 'duel_created'
  | 'vote_submitted'
  | 'share_landing';

export type AnalyticsProps = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (
      command: 'event' | 'config' | 'js',
      targetOrEvent: string | Date,
      params?: Record<string, unknown>
    ) => void;
    umami?: {
      track: (eventName: string, data?: Record<string, unknown>) => void;
    };
  }
}

export function trackEvent(
  eventName: AnalyticsEventName,
  props: AnalyticsProps = {}
): void {
  if (typeof window === 'undefined') {
    return;
  }

  const payload: Record<string, string | number | boolean> = {
    tool_name: TOOL_NAME,
  };

  for (const [key, value] of Object.entries(props)) {
    if (value !== undefined) {
      payload[key] = value;
    }
  }

  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, payload);
    }
    if (window.umami && typeof window.umami.track === 'function') {
      window.umami.track(eventName, payload);
    }
    if (process.env.NODE_ENV === 'development') {
      console.info(`[analytics:${eventName}]`, payload);
    }
  } catch {
    // Analytics must never break the voter or maker flow
  }
}

export function detectShareArrival(): { isSharedVisit: boolean; refCode: string | null } {
  if (typeof window === 'undefined') {
    return { isSharedVisit: false, refCode: null };
  }
  const params = new URLSearchParams(window.location.search);
  const isSharedVisit = params.get('ref') === 'share';
  const refCode = params.get('r');
  return {
    isSharedVisit,
    refCode: refCode ? refCode.trim() : null,
  };
}
