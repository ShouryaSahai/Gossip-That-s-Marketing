'use client';

import Script from 'next/script';
import { ANALYTICS_ID } from '@/lib/config';

const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]{4,64}$/;

export function AnalyticsScript() {
  if (!ANALYTICS_ID || !SAFE_ID_PATTERN.test(ANALYTICS_ID)) {
    return null;
  }

  const isGa4 = ANALYTICS_ID.startsWith('G-') || ANALYTICS_ID.startsWith('GT-');

  if (isGa4) {
    return (
      <>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`}
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', ${JSON.stringify(ANALYTICS_ID)}, { anonymize_ip: true });`}
        </Script>
      </>
    );
  }

  return (
    <Script
      src="https://cloud.umami.is/script.js"
      data-website-id={ANALYTICS_ID}
      strategy="afterInteractive"
    />
  );
}
