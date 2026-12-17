'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link, usePathname } from '@/i18n/routing'
import { ThemeToggle } from './theme-toggle'
import { LanguageSwitcher } from './language-switcher'

const NAV = [
  { key: 'alumni', href: '/alumni' },
  { key: 'universe', href: '/universe' },
  { key: 'about', href: { pathname: '/', hash: 'about' } },
] as const

export function Header() {
  const t = useTranslations('Header')
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu after navigation and on Escape.
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const isActive = (href: (typeof NAV)[number]['href']) =>
    typeof href === 'string' && pathname.startsWith(href)

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300',
        scrolled || open
          ? 'border-border bg-background/90 border-dashed backdrop-blur-md'
          : 'border-transparent'
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="focus-visible:ring-ring/50 flex items-center gap-2.5 rounded-sm outline-none focus-visible:ring-[3px]"
        >
          <span
            aria-hidden="true"
            className="bg-foreground text-background flex h-8 w-8 items-center justify-center rounded-sm font-mono text-xs font-semibold"
          >
            48
          </span>
          <span className="font-mono text-sm tracking-tight">
            48<span className="text-hub-ink font-semibold">hub</span>
          </span>
        </Link>

        <nav aria-label={t('navLabel')} className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map(item => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={cn(
                    'focus-visible:ring-ring/50 relative block rounded-sm px-3 py-2 font-mono text-xs tracking-widest uppercase outline-none focus-visible:ring-[3px]',
                    isActive(item.href)
                      ? 'text-foreground after:bg-hub after:absolute after:inset-x-3 after:-bottom-px after:h-0.5'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
          <Link
            href="/me"
            className="border-border hover:bg-muted focus-visible:ring-ring/50 ml-2 hidden h-9 items-center rounded-sm border border-dashed px-3 font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px] sm:inline-flex"
          >
            {t('mySpace')}
          </Link>
          <button
            type="button"
            onClick={() => setOpen(value => !value)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t('closeMenu') : t('openMenu')}
            className="border-border hover:bg-muted focus-visible:ring-ring/50 ml-1 flex h-9 w-9 items-center justify-center rounded-sm border border-dashed outline-none focus-visible:ring-[3px] md:hidden"
          >
            <span aria-hidden="true" className="flex w-4 flex-col gap-1">
              <span
                className={cn(
                  'bg-foreground h-px transition-transform',
                  open && 'translate-y-[5px] rotate-45'
                )}
              />
              <span className={cn('bg-foreground h-px', open && 'opacity-0')} />
              <span
                className={cn(
                  'bg-foreground h-px transition-transform',
                  open && '-translate-y-[5px] -rotate-45'
                )}
              />
            </span>
          </button>
        </div>
      </div>

      <nav
        id="mobile-menu"
        aria-label={t('navLabel')}
        hidden={!open}
        className="border-border border-t border-dashed px-4 pb-4 md:hidden"
      >
        <ul className="flex flex-col pt-2">
          {NAV.map(item => (
            <li key={item.key}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className="hover:bg-muted flex items-center gap-3 rounded-sm px-3 py-3 font-mono text-sm tracking-widest uppercase"
              >
                <span className="text-hub-ink" aria-hidden="true">
                  {'>'}
                </span>
                {t(item.key)}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/me"
              onClick={() => setOpen(false)}
              className="hover:bg-muted flex items-center gap-3 rounded-sm px-3 py-3 font-mono text-sm tracking-widest uppercase"
            >
              <span className="text-hub-ink" aria-hidden="true">
                {'>'}
              </span>
              {t('mySpace')}
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  )
}
