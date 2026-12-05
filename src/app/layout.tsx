import type { Metadata, Viewport } from 'next';
import { AnalyticsScript } from '@/components/AnalyticsScript';
import { SITE_URL } from '@/lib/config';
import '@/styles/globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'jammie duel — two lines, one winner.',
  description:
    'pick your favourite ad line in 30 seconds, see your taste type, and share your card. no sign-up.',
  icons: {
    icon: '/jammie/favicon.svg',
  },
  openGraph: {
    title: 'jammie duel — two lines, one winner.',
    description:
      'pick your favourite ad line in 30 seconds, see your taste type, and share your card.',
    type: 'website',
    images: [
      {
        url: '/api/og/demo',
        width: 1200,
        height: 630,
        alt: 'jammie duel — two lines, one winner.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'jammie duel — two lines, one winner.',
    description:
      'pick your favourite ad line in 30 seconds, see your taste type, and share your card.',
    images: ['/api/og/demo'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#D7192F',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-fg antialiased">
        {children}
        <AnalyticsScript />
      </body>
    </html>
  );
}
