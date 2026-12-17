'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowUpRight, BadgeCheck, Mail, X } from 'lucide-react'
import Crosshair from '@/components/rb/Crosshair'
import DotGrid from '@/components/rb/DotGrid'
import { PixelAvatar } from '@/components/pixel-avatar'
import { Link, useRouter } from '@/i18n/routing'
import { cn } from '@/lib/utils'
import { useDotColors } from '@/components/use-dot-colors'

export interface StageRegion {
  id: string
  code: string
  /** Already translated, including the "other" region. */
  label: string
  /** The specialization filter to apply, or null for the "other" region. */
  field: string | null
  box: { x: number; y: number; w: number; h: number }
  total: number
  matching: number
}

export interface StageStar {
  handle: string
  name: string
  matricule: string
  headline: string | null
  specialization: string | null
  batch: string | null
  city: string | null
  country: string | null
  skills: string[]
  openTo: string[]
  projects: string[]
  available: boolean
  matches: boolean
  region: string
  x: number
  y: number
}

export interface StageLink {
  batch: string
  from: [number, number]
  to: [number, number]
}

const EASE = [0.2, 0.7, 0.2, 1] as const
const TICKS = Array.from({ length: 11 }, (_, i) => i * 10)

/**
 * The talent universe: one dashed frame per specialization, one square per
 * alumni, dashed lines between alumni of the same cohort. Each square is a
 * button; the profile opens in a side panel and its handle goes into the
 * address, so the view can be shared.
 */
export function UniverseStage({
  regions,
  stars,
  links,
  zoomRegion,
  batch,
  openToLabels,
}: {
  regions: StageRegion[]
  stars: StageStar[]
  links: StageLink[]
  /** The region to zoom on, from the specialization filter. */
  zoomRegion: string | null
  batch: string | null
  openToLabels: Record<string, string>
}) {
  const t = useTranslations('Discovery')
  const router = useRouter()
  const searchParams = useSearchParams()
  const reduce = useReducedMotion()
  const dots = useDotColors()
  const stageRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const [, startTransition] = useTransition()

  const [selected, setSelected] = useState<string | null>(
    searchParams.get('profile')
  )
  const star = stars.find(item => item.handle === selected) ?? null

  const replaceQuery = useCallback(
    (patch: Record<string, string | null>) => {
      const query: Record<string, string> = {}
      searchParams.forEach((value, key) => {
        query[key] = value
      })
      for (const [key, value] of Object.entries(patch)) {
        if (value === null) delete query[key]
        else query[key] = value
      }
      startTransition(() => {
        router.replace({ pathname: '/universe', query }, { scroll: false })
      })
    },
    [router, searchParams]
  )

  const open = (handle: string, trigger: HTMLElement) => {
    triggerRef.current = trigger
    setSelected(handle)
    // Shallow update: the panel is already drawn from the stars.
    const params = new URLSearchParams(searchParams.toString())
    params.set('profile', handle)
    window.history.replaceState(null, '', `?${params.toString()}`)
  }

  const close = useCallback(() => {
    setSelected(null)
    const params = new URLSearchParams(searchParams.toString())
    params.delete('profile')
    const qs = params.toString()
    window.history.replaceState(
      null,
      '',
      qs ? `?${qs}` : window.location.pathname
    )
    requestAnimationFrame(() =>
      triggerRef.current?.focus({ preventScroll: true })
    )
  }, [searchParams])

  const zoomBox = zoomRegion
    ? (regions.find(region => region.id === zoomRegion)?.box ?? null)
    : null
  const scale = zoomBox
    ? Math.min(2.2, Math.min(100 / zoomBox.w, 100 / zoomBox.h) * 0.62)
    : 1
  const cx = zoomBox ? zoomBox.x + zoomBox.w / 2 : 50
  const cy = zoomBox ? zoomBox.y + zoomBox.h / 2 : 50
  const shift = star ? -14 : 0
  const transition = { duration: reduce ? 0 : 0.45, ease: EASE }

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none mb-2 hidden justify-between pl-8 font-mono text-[10px] tracking-wider md:flex"
      >
        {TICKS.map(tick => (
          <span key={tick} className="w-0 whitespace-nowrap">
            {String(tick).padStart(3, '0')}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <div
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none hidden w-6 flex-col justify-between font-mono text-[10px] tracking-wider md:flex"
        >
          {TICKS.map(tick => (
            <span key={tick} className="h-0 leading-none">
              {String(tick).padStart(3, '0')}
            </span>
          ))}
        </div>

        <div
          ref={stageRef}
          role="region"
          aria-label={t('universeLabel')}
          className="border-border bg-background text-foreground relative h-[620px] flex-1 overflow-hidden border"
        >
          <DotGrid
            className="absolute inset-0"
            dotSize={2}
            gap={14}
            baseColor={dots.base}
            activeColor={dots.active}
            proximity={110}
            shockRadius={180}
            shockStrength={4}
            glow={0.4}
            opacity={0.9}
          />

          <motion.div
            className="absolute inset-0 origin-center"
            initial={false}
            animate={{
              scale,
              x: `${-(cx - 50) * scale + shift}%`,
              y: `${-(cy - 50) * scale}%`,
            }}
            transition={transition}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
            >
              {links.map((link, i) => (
                <line
                  key={i}
                  x1={link.from[0]}
                  y1={link.from[1]}
                  x2={link.to[0]}
                  y2={link.to[1]}
                  stroke={batch === link.batch ? 'var(--hub-ink)' : '#71717a'}
                  strokeOpacity={
                    batch ? (batch === link.batch ? 0.9 : 0.06) : 0.4
                  }
                  strokeWidth={1}
                  strokeDasharray="2 4"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            {regions.map(region => {
              const active = zoomRegion === region.id
              const dim = zoomRegion !== null && !active
              return (
                <div
                  key={region.id}
                  className={cn(
                    'absolute border border-dashed transition-colors duration-300',
                    active ? 'border-foreground/50' : 'border-border'
                  )}
                  style={{
                    left: `${region.box.x}%`,
                    top: `${region.box.y}%`,
                    width: `${region.box.w}%`,
                    height: `${region.box.h}%`,
                    opacity: dim ? 0.35 : 1,
                  }}
                >
                  <motion.button
                    type="button"
                    disabled={region.field === null}
                    onClick={() =>
                      replaceQuery({
                        field: active ? null : region.field,
                        profile: null,
                      })
                    }
                    aria-pressed={active}
                    className="focus-visible:ring-hub bg-background text-muted-foreground hover:text-foreground focus-visible:text-foreground disabled:hover:text-muted-foreground absolute -top-px left-0 flex h-6 origin-bottom-left -translate-y-full items-center gap-2 pr-2 font-mono text-[11px] tracking-[0.14em] uppercase outline-none focus-visible:ring-1 disabled:cursor-default"
                    animate={{ scale: 1 / scale }}
                    transition={transition}
                  >
                    <span className="text-muted-foreground/70">
                      [{region.code}]
                    </span>
                    {region.label}
                    <span className="text-muted-foreground/70">
                      · {String(region.matching).padStart(2, '0')}
                    </span>
                  </motion.button>
                </div>
              )
            })}

            {stars.map(item => {
              const isSelected = selected === item.handle
              const label = [
                item.name,
                item.headline,
                item.batch && t('cohortShort', { batch: item.batch }),
                item.available && t('availableNow'),
              ]
                .filter(Boolean)
                .join(', ')
              return (
                <motion.button
                  key={item.handle}
                  type="button"
                  data-star
                  aria-label={label}
                  disabled={!item.matches}
                  onClick={event => open(item.handle, event.currentTarget)}
                  className="group absolute flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center outline-none disabled:pointer-events-none"
                  style={{ left: `${item.x}%`, top: `${item.y}%` }}
                  initial={false}
                  animate={{
                    scale: 1 / scale,
                    opacity: item.matches ? 1 : 0.14,
                  }}
                  transition={transition}
                >
                  <span
                    className={cn(
                      'block size-2.5 transition-transform duration-150 group-hover:scale-125 group-focus-visible:scale-125',
                      item.available
                        ? 'bg-hub'
                        : 'border-foreground/60 border bg-transparent',
                      'group-focus-visible:outline-hub group-focus-visible:outline group-focus-visible:outline-1 group-focus-visible:outline-offset-[5px]',
                      isSelected &&
                        'outline-hub outline outline-1 outline-offset-[5px]'
                    )}
                  />
                  <span
                    className={cn(
                      'border-border bg-background text-foreground pointer-events-none absolute top-full left-1/2 mt-0.5 -translate-x-1/2 border px-1.5 py-0.5 font-mono text-[10px] tracking-wider whitespace-nowrap uppercase opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100',
                      (isSelected || zoomRegion === item.region) &&
                        'opacity-100'
                    )}
                  >
                    {item.name}
                  </span>
                </motion.button>
              )
            })}
          </motion.div>

          <Crosshair
            containerRef={stageRef}
            color="#a1a1aa"
            opacity={0.35}
            lineStyle="dashed"
            showCoordinates
            targetSelector="[data-star]"
            targetEffect="lock"
          />

          <div className="border-border bg-background/90 text-muted-foreground pointer-events-none absolute bottom-0 left-0 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-r px-3 py-2 font-mono text-[10px] tracking-wider uppercase">
            <span className="flex items-center gap-1.5">
              <span className="bg-hub size-2" />
              {t('legendAvailable')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="border-foreground/60 size-2 border" />
              {t('legendAlumni')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="border-foreground/50 h-px w-4 border-t border-dashed" />
              {t('legendCohort')}
            </span>
          </div>

          {zoomRegion && (
            <button
              type="button"
              onClick={() => replaceQuery({ field: null, profile: null })}
              className="focus-visible:ring-hub border-border bg-background text-muted-foreground hover:text-foreground absolute top-3 left-3 flex h-8 items-center gap-1.5 border px-3 font-mono text-[11px] tracking-wider uppercase outline-none focus-visible:ring-1"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {t('overview')}
            </button>
          )}
        </div>
      </div>

      <ProfilePanel star={star} onClose={close} openToLabels={openToLabels} />
    </div>
  )
}

/**
 * Side panel with the profile summary. It does not block the page; Escape
 * or the close button closes it and gives focus back to the square.
 */
function ProfilePanel({
  star,
  onClose,
  openToLabels,
}: {
  star: StageStar | null
  onClose: () => void
  openToLabels: Record<string, string>
}) {
  const t = useTranslations('Discovery')
  const reduce = useReducedMotion()
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!star) return
    headingRef.current?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [star, onClose])

  return (
    <AnimatePresence>
      {star && (
        <motion.aside
          key={star.handle}
          aria-labelledby="universe-panel-title"
          className="border-border bg-background fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l sm:w-[360px]"
          initial={reduce ? false : { x: 40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { x: 40, opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
        >
          <div className="border-border flex items-center justify-between border-b border-dashed px-5 py-3">
            <span className="text-muted-foreground flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] uppercase">
              <BadgeCheck
                className="text-hub-ink size-3.5"
                aria-hidden="true"
              />
              {t('verified')}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="hover:bg-muted focus-visible:ring-ring/50 p-1.5 outline-none focus-visible:ring-[3px]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6">
            <div className="flex items-start gap-4">
              <PixelAvatar seed={star.handle} size={56} />
              <div className="min-w-0">
                <h2
                  id="universe-panel-title"
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-semibold outline-none"
                >
                  {star.name}
                </h2>
                {star.headline && (
                  <p className="mt-1 text-sm">{star.headline}</p>
                )}
                <p className="text-muted-foreground mt-2 font-mono text-[11px]">
                  {[star.matricule, star.specialization, star.batch]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {(star.city || star.country) && (
                  <p className="text-muted-foreground mt-1 text-xs">
                    {[star.city, star.country].filter(Boolean).join(', ')}
                  </p>
                )}
                {star.available && (
                  <span className="bg-hub text-hub-foreground mt-3 inline-block px-2 py-0.5 font-mono text-[10px] uppercase">
                    {t('availableNow')}
                  </span>
                )}
              </div>
            </div>

            {star.skills.length > 0 && (
              <section>
                <h3 className="text-muted-foreground mb-2 font-mono text-[10px] tracking-[0.16em] uppercase">
                  {t('skills')}
                </h3>
                <ul className="flex flex-wrap gap-1.5">
                  {star.skills.map(skill => (
                    <li
                      key={skill}
                      className="border-border border border-dashed px-2 py-0.5 font-mono text-[11px]"
                    >
                      {skill}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {star.projects.length > 0 && (
              <section>
                <h3 className="text-muted-foreground mb-2 font-mono text-[10px] tracking-[0.16em] uppercase">
                  {t('projects')}
                </h3>
                <ul className="space-y-1.5">
                  {star.projects.slice(0, 4).map(project => (
                    <li
                      key={project}
                      className="flex items-center justify-between gap-2 font-mono text-[11px]"
                    >
                      <span className="truncate">{project}</span>
                      <span className="text-muted-foreground border-border border px-1 text-[9px] uppercase">
                        GitHub
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {star.openTo.length > 0 && (
              <section>
                <h3 className="text-muted-foreground mb-2 font-mono text-[10px] tracking-[0.16em] uppercase">
                  {t('openTo')}
                </h3>
                <ul className="flex flex-wrap gap-1.5">
                  {star.openTo.map(item => (
                    <li
                      key={item}
                      className="bg-muted px-2 py-0.5 font-mono text-[11px]"
                    >
                      {openToLabels[item] ?? item}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <div className="border-border grid gap-2 border-t border-dashed p-5">
            <Link
              href={`/alumni/${star.handle}/contact`}
              className="bg-hub text-hub-foreground hover:bg-hub/90 focus-visible:ring-ring/50 flex h-10 items-center justify-center gap-2 font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px]"
            >
              <Mail className="size-4" aria-hidden="true" />
              {t('contact')}
            </Link>
            <Link
              href={`/alumni/${star.handle}`}
              className="border-border hover:bg-muted focus-visible:ring-ring/50 flex h-10 items-center justify-center gap-2 border border-dashed font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px]"
            >
              {t('viewProfile')}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
