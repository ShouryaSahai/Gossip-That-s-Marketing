import type { Metadata } from 'next';
import { VoterDuelClient } from '@/components/voter/VoterDuelClient';
import { getServerToolName } from '@/lib/config';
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
    description:
      'vote on two ad lines in 30 seconds and get your taste type. no sign-up.',
    openGraph: {
      title: 'two lines, one winner.',
      description:
        'vote on two ad lines in 30 seconds and get your taste type.',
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
      description:
        'vote on two ad lines in 30 seconds and get your taste type.',
      images: [`/api/og/${safeSlug}`],
    },
  };
}

/**
 * Voter duel page (PRD sections 5.2 & 5.3).
 * Owner: Shourya (branch: feat/voter)
 */
export default async function VoterDuelPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const toolName = getServerToolName();

  return (
    <VoterDuelClient
      initialDuel={{ ...MOCK_PUBLIC_DUEL, slug }}
      toolName={toolName}
    />
  );
}
