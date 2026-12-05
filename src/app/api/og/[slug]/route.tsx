import { ImageResponse } from 'next/og';
import { NextRequest, NextResponse } from 'next/server';
import { resolveOgDuelPayload } from '@/lib/card-data';
import { getOgAssets } from '@/lib/og-assets';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const payload = await resolveOgDuelPayload(slug, request.nextUrl.searchParams);
    if (!payload) {
      return NextResponse.json({ error: 'duel not found' }, { status: 404 });
    }

    const assets = await getOgAssets();
    const mascotSrc = assets.mascots['/jammie/mascot/strawberry-happy.png'];

    const votesLabel =
      payload.voteCount > 0 ? `${payload.voteCount} votes in` : 'live ad duel';

    return new ImageResponse(
      (
        <div
          style={{
            width: '1200px',
            height: '630px',
            display: 'flex',
            backgroundColor: '#EEF0F2',
            padding: '32px',
            fontFamily: 'Hanken Grotesk',
            color: '#0D0F12',
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'flex',
              justifyContent: 'space-between',
              backgroundColor: '#FFFFFF',
              borderRadius: '32px',
              border: '2px solid #E3E5E8',
              padding: '44px 48px',
              overflow: 'hidden',
              boxShadow: '10px 12px 0 rgba(13,15,18,0.14)',
            }}
          >
            {/* Left column: Headline + CTA */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                width: '660px',
              }}
            >
              {/* Top pills */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <img
                  src={assets.wordmarkInkDataUrl}
                  alt="jammie"
                  width={48}
                  height={48}
                  style={{ objectFit: 'contain' }}
                />
                <div
                  style={{
                    backgroundColor: '#F3F4F6',
                    border: '1px solid #E3E5E8',
                    borderRadius: '999px',
                    padding: '8px 18px',
                    fontFamily: 'JetBrains Mono',
                    fontWeight: 500,
                    fontSize: '20px',
                    color: '#474C55',
                  }}
                >
                  {payload.category}
                </div>
                <div
                  style={{
                    backgroundColor: 'rgba(215, 25, 47, 0.12)',
                    borderRadius: '999px',
                    padding: '8px 18px',
                    fontFamily: 'JetBrains Mono',
                    fontWeight: 500,
                    fontSize: '20px',
                    color: '#B3122A',
                  }}
                >
                  {votesLabel}
                </div>
              </div>

              {/* Display Headline */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div
                  style={{
                    fontFamily: 'Sofia Sans Extra Condensed',
                    fontWeight: 900,
                    fontSize: '112px',
                    lineHeight: 0.9,
                    color: '#0D0F12',
                  }}
                >
                  two lines, one winner.
                </div>
                <div
                  style={{
                    fontSize: '30px',
                    color: '#474C55',
                    lineHeight: 1.3,
                  }}
                >
                  pick your favourite ad line in 30 seconds and get your taste type.
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div
                  style={{
                    backgroundColor: '#D7192F',
                    color: '#FFFFFF',
                    fontSize: '26px',
                    fontWeight: 700,
                    padding: '16px 30px',
                    borderRadius: '999px',
                  }}
                >
                  tap to vote · no sign-up
                </div>
                <div
                  style={{
                    fontFamily: 'JetBrains Mono',
                    fontWeight: 500,
                    fontSize: '22px',
                    color: '#696F79',
                  }}
                >
                  jammie.ai
                </div>
              </div>
            </div>

            {/* Right column: Duel visual card + mascot */}
            <div
              style={{
                width: '360px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                backgroundColor: '#F3F4F6',
                borderRadius: '26px',
                border: '2px solid #E3E5E8',
                padding: '28px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    fontFamily: 'JetBrains Mono',
                    fontWeight: 500,
                    fontSize: '20px',
                    color: '#696F79',
                  }}
                >
                  pick a side
                </div>
                <img
                  src={mascotSrc}
                  alt="jammie mascot"
                  width={96}
                  height={96}
                  style={{ objectFit: 'contain' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '18px',
                    border: '2px solid #E3E5E8',
                    padding: '18px 22px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ fontSize: '26px', fontWeight: 700 }}>line a</div>
                  <div
                    style={{
                      fontFamily: 'JetBrains Mono',
                      fontWeight: 500,
                      fontSize: '20px',
                      color: '#B3122A',
                    }}
                  >
                    tap
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '18px',
                    border: '2px solid #E3E5E8',
                    padding: '18px 22px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ fontSize: '26px', fontWeight: 700 }}>line b</div>
                  <div
                    style={{
                      fontFamily: 'JetBrains Mono',
                      fontWeight: 500,
                      fontSize: '20px',
                      color: '#B3122A',
                    }}
                  >
                    tap
                  </div>
                </div>

                {payload.hasThirdOption ? (
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '18px',
                      border: '2px solid #E3E5E8',
                      padding: '18px 22px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ fontSize: '26px', fontWeight: 700 }}>line c</div>
                    <div
                      style={{
                        fontFamily: 'JetBrains Mono',
                        fontWeight: 500,
                        fontSize: '20px',
                        color: '#B3122A',
                      }}
                    >
                      tap
                    </div>
                  </div>
                ) : null}
              </div>

              <div
                style={{
                  fontFamily: 'JetBrains Mono',
                  fontWeight: 500,
                  fontSize: '18px',
                  color: '#696F79',
                }}
              >
                +2 points · shareable card
              </div>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: assets.fonts,
        headers: {
          'Cache-Control': 'public, max-age=60, s-maxage=300',
        },
      }
    );
  } catch (err) {
    console.error('Failed to render OG preview:', err);
    return NextResponse.json({ error: 'failed to render og preview' }, { status: 500 });
  }
}
