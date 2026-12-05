import { ImageResponse } from 'next/og';
import { NextRequest, NextResponse } from 'next/server';
import { TASTE_BY_CHIP } from '@/lib/config';
import { resolveShareCardPayload } from '@/lib/card-data';
import { getOgAssets } from '@/lib/og-assets';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ voteId: string }> }
) {
  try {
    const { voteId } = await context.params;
    const payload = await resolveShareCardPayload(voteId, request.nextUrl.searchParams);
    if (!payload) {
      return NextResponse.json({ error: 'vote not found' }, { status: 404 });
    }

    const assets = await getOgAssets();
    const tasteMeta = TASTE_BY_CHIP[payload.chip];
    const mascotSrc =
      assets.mascots[tasteMeta.mascotImage] ||
      assets.mascots['/jammie/mascot/strawberry-celebrating.png'];

    const crowdPill =
      payload.crowdAgreed === true
        ? 'with the crowd'
        : payload.crowdAgreed === false
        ? 'against the crowd'
        : '30s ad taste check';

    const displayLink =
      payload.shortLink.length > 36
        ? `${payload.shortLink.slice(0, 35)}…`
        : payload.shortLink;

    return new ImageResponse(
      (
        <div
          style={{
            width: '1080px',
            height: '1350px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: '#EEF0F2',
            padding: '48px',
            fontFamily: 'Hanken Grotesk',
            color: '#0D0F12',
          }}
        >
          {/* Main Paper Card */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              flex: 1,
              backgroundColor: '#FFFFFF',
              borderRadius: '36px',
              border: '2px solid #E3E5E8',
              padding: '56px',
              overflow: 'hidden',
              boxShadow: '12px 14px 0 rgba(13,15,18,0.14)',
            }}
          >
            {/* Header Row: Jammie badge + Waitlist cue */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <img
                  src={assets.wordmarkInkDataUrl}
                  alt="jammie"
                  width={52}
                  height={52}
                  style={{ objectFit: 'contain' }}
                />
                <div
                  style={{
                    backgroundColor: '#F3F4F6',
                    color: '#474C55',
                    fontSize: '22px',
                    fontFamily: 'JetBrains Mono',
                    fontWeight: 500,
                    padding: '10px 18px',
                    borderRadius: '999px',
                    border: '1px solid #E3E5E8',
                  }}
                >
                  jammie duel
                </div>
              </div>

              <div
                style={{
                  backgroundColor: '#D7192F',
                  color: '#FFFFFF',
                  fontSize: '22px',
                  fontWeight: 700,
                  padding: '12px 24px',
                  borderRadius: '999px',
                }}
              >
                join the waitlist
              </div>
            </div>

            {/* Center Hero: Mascot + Taste Type */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '22px',
                marginTop: '20px',
                marginBottom: '20px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '28px',
                }}
              >
                <div
                  style={{
                    width: '190px',
                    height: '190px',
                    borderRadius: '32px',
                    backgroundColor: '#F3F4F6',
                    border: '2px solid #E3E5E8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <img
                    src={mascotSrc}
                    alt="jammie mascot"
                    width={156}
                    height={156}
                    style={{ objectFit: 'contain' }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'JetBrains Mono',
                      fontSize: '22px',
                      fontWeight: 500,
                      color: '#696F79',
                    }}
                  >
                    my ad taste type
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '999px',
                        backgroundColor: tasteMeta.accentHex,
                      }}
                    />
                    <div
                      style={{
                        fontSize: '24px',
                        fontWeight: 700,
                        color: '#23272E',
                      }}
                    >
                      {crowdPill}
                    </div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  fontFamily: 'Sofia Sans Extra Condensed',
                  fontWeight: 900,
                  fontSize: '120px',
                  lineHeight: 0.92,
                  letterSpacing: '-0.01em',
                  color: '#0D0F12',
                  maxWidth: '872px',
                }}
              >
                {payload.tasteType}
              </div>

              <div
                style={{
                  fontSize: '32px',
                  lineHeight: 1.3,
                  color: '#474C55',
                  maxWidth: '840px',
                }}
              >
                {tasteMeta.tagline}
              </div>
            </div>

            {/* Stats Row: Rarity + Points */}
            <div
              style={{
                display: 'flex',
                gap: '20px',
              }}
            >
              <div
                style={{
                  flex: 1,
                  backgroundColor: '#F3F4F6',
                  borderRadius: '24px',
                  padding: '28px 32px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  border: '1px solid #E3E5E8',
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
                  rarity
                </div>
                <div
                  style={{
                    fontSize: '40px',
                    fontWeight: 700,
                    color: '#B3122A',
                  }}
                >
                  {payload.rarityText}
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  backgroundColor: '#F3F4F6',
                  borderRadius: '24px',
                  padding: '28px 32px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  border: '1px solid #E3E5E8',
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
                  earned
                </div>
                <div
                  style={{
                    fontSize: '40px',
                    fontWeight: 700,
                    color: '#0D0F12',
                  }}
                >
                  {`+${payload.points} points`}
                </div>
              </div>
            </div>

            {/* Spoiler-free Teaser + Short Link */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '18px',
                marginTop: '24px',
                paddingTop: '24px',
                borderTop: '2px solid #EDEFF1',
              }}
            >
              <div
                style={{
                  fontSize: '34px',
                  fontWeight: 700,
                  color: '#0D0F12',
                }}
              >
                i picked a side. which one would you?
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  backgroundColor: '#0D0F12',
                  color: '#FFFFFF',
                  borderRadius: '20px',
                  padding: '22px 28px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    fontFamily: 'JetBrains Mono',
                    fontWeight: 500,
                    fontSize: '22px',
                    color: '#F2F3F5',
                    maxWidth: '580px',
                    overflow: 'hidden',
                  }}
                >
                  {displayLink}
                </div>
                <div
                  style={{
                    fontSize: '22px',
                    fontWeight: 700,
                    color: '#FF6B75',
                    flexShrink: 0,
                  }}
                >
                  30s · no sign-up
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
      {
        width: 1080,
        height: 1350,
        fonts: assets.fonts,
        headers: {
          'Cache-Control': 'public, max-age=60, s-maxage=300',
        },
      }
    );
  } catch (err) {
    console.error('Failed to render share card:', err);
    return NextResponse.json({ error: 'failed to render share card' }, { status: 500 });
  }
}
