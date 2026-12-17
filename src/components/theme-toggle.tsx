'use client'

import { useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'
import { useTranslations } from 'next-intl'
import { Monitor, Moon, Sun } from 'lucide-react'

const ORDER = ['system', 'light', 'dark'] as const
type ThemeChoice = (typeof ORDER)[number]
const ICONS = { system: Monitor, light: Sun, dark: Moon }

/**
 * Cycles between the device setting, light and dark. The device setting is
 * the default, so visitors get the theme they already use.
 */
export function ThemeToggle() {
  const t = useTranslations('Theme')
  const { theme, setTheme } = useTheme()
  // false during server render and hydration, true once on the client
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  if (!mounted) {
    return <span aria-hidden="true" className="size-9" />
  }

  const current: ThemeChoice = ORDER.includes(theme as ThemeChoice)
    ? (theme as ThemeChoice)
    : 'system'
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length]
  const Icon = ICONS[current]

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={t('switch', { current: t(current), next: t(next) })}
      title={t(current)}
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 flex size-9 items-center justify-center rounded-sm outline-none focus-visible:ring-[3px]"
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  )
}
