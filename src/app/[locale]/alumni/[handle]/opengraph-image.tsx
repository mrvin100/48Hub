import { ImageResponse } from 'next/og'
import { findPublicProfile, summaryOf } from '@/modules/profiles'

export const alt = '48hub alumni profile'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const ACCENT = '#C6F432'
const BACKGROUND = '#0B0D0A'

/** The preview shown when a profile link is shared, in the v2 look. */
export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>
}) {
  const { handle } = await params
  const profile = await findPublicProfile(handle)
  const name = profile?.name ?? '48hub'
  const summary = profile ? summaryOf(profile) : ''
  const meta = profile
    ? [profile.matricule, profile.batch].filter(Boolean).join('  ·  ')
    : ''

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        color: '#F4F4F0',
        backgroundColor: BACKGROUND,
        backgroundImage:
          'radial-gradient(circle, rgba(255,255,255,0.14) 1.5px, transparent 1.5px)',
        backgroundSize: '28px 28px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
            border: `2px dashed ${ACCENT}`,
            color: ACCENT,
            fontSize: 20,
          }}
        >
          48
        </div>
        <div style={{ display: 'flex', fontSize: 26, letterSpacing: 2 }}>
          48HUB
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', fontSize: 76, fontWeight: 700 }}>
          {name}
        </div>
        {summary && (
          <div style={{ display: 'flex', fontSize: 36, color: '#C9CBC4' }}>
            {summary.length > 90 ? `${summary.slice(0, 87)}…` : summary}
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '2px dashed rgba(255,255,255,0.25)',
          paddingTop: 28,
          fontSize: 24,
        }}
      >
        <div style={{ display: 'flex', color: '#C9CBC4' }}>{meta}</div>
        {profile && (
          <div
            style={{
              display: 'flex',
              backgroundColor: ACCENT,
              color: BACKGROUND,
              padding: '8px 16px',
            }}
          >
            48ID VERIFIED
          </div>
        )}
      </div>
    </div>,
    size
  )
}
