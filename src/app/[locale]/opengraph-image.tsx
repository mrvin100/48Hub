import { ImageResponse } from 'next/og'
import { getTranslations } from 'next-intl/server'
import { isLocale, routing } from '@/i18n/routing'

export const alt = '48hub'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const ACCENT = '#C6F432'
const BACKGROUND = '#0B0D0A'

/**
 * The preview shown when a 48hub link is shared, in the v2 look. Pages
 * with their own image, such as public profiles, replace it.
 */
export default async function Image({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({
    locale: isLocale(locale) ? locale : routing.defaultLocale,
    namespace: 'Home',
  })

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

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            display: 'flex',
            fontSize: 22,
            letterSpacing: 4,
            color: ACCENT,
            textTransform: 'uppercase',
          }}
        >
          {t('eyebrow')}
        </div>
        <div style={{ display: 'flex', fontSize: 64, fontWeight: 700 }}>
          {t('titleLead')}
        </div>
        <div style={{ display: 'flex', fontSize: 64, color: '#8A8C86' }}>
          {t('titleRest')}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 10,
          borderTop: '2px dashed rgba(255,255,255,0.25)',
          paddingTop: 28,
        }}
      >
        {Array.from({ length: 34 }, (_, index) => (
          <div
            key={index}
            style={{
              display: 'flex',
              width: index % 5 === 2 ? 10 : 6,
              height: index % 5 === 2 ? 10 : 6,
              borderRadius: 999,
              backgroundColor:
                index % 5 === 2 ? ACCENT : 'rgba(255,255,255,0.35)',
            }}
          />
        ))}
      </div>
    </div>,
    size
  )
}
