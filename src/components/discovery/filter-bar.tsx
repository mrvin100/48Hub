'use client'

import { useEffect, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Link, useRouter } from '@/i18n/routing'
import { cn } from '@/lib/utils'
import {
  PATHS,
  filterQuery,
  type DiscoveryView,
  type Facet,
  type FilterState,
} from './filter-query'

const EMPTY: FilterState = {
  q: null,
  field: null,
  batch: null,
  available: false,
  open: null,
  skill: null,
}

/**
 * Search, filters, applied filters as chips and the result count. Every
 * change goes into the address, so a search can be shared and the page is
 * rendered on the server with the new results.
 */
export function FilterBar({
  view,
  filters,
  fields,
  batches,
  openToOptions,
  skillLabel,
  fieldLabel,
  count,
  total,
}: {
  view: DiscoveryView
  filters: FilterState
  fields: Facet[]
  batches: Facet[]
  openToOptions: { value: string; label: string }[]
  /** The label of the skill in the address, when it is known. */
  skillLabel?: string | null
  /** Label of a specialization value, such as the "other" region. */
  fieldLabel?: (value: string) => string
  count: number
  total: number
}) {
  const t = useTranslations('Discovery')
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [q, setQ] = useState(filters.q ?? '')
  // When the address changes (a chip, "clear all", back), show its search.
  const [addressQ, setAddressQ] = useState(filters.q)
  if (filters.q !== addressQ) {
    setAddressQ(filters.q)
    setQ(filters.q ?? '')
  }

  const go = (next: Partial<FilterState>) => {
    const query = filterQuery({ ...filters, ...next })
    startTransition(() => {
      router.replace({ pathname: PATHS[view], query }, { scroll: false })
    })
  }

  // Search as the visitor types, once they pause.
  useEffect(() => {
    const value = q.trim()
    if (value === (filters.q ?? '')) return
    const timer = setTimeout(() => go({ q: value || null }), 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const labelOfField = (value: string) => fieldLabel?.(value) ?? value
  const chips = [
    filters.q && {
      key: 'q',
      label: t('chipQuery', { q: filters.q }),
      clear: () => {
        setQ('')
        go({ q: null })
      },
    },
    filters.field && {
      key: 'field',
      label: labelOfField(filters.field),
      clear: () => go({ field: null }),
    },
    filters.batch && {
      key: 'batch',
      label: t('chipBatch', { batch: filters.batch }),
      clear: () => go({ batch: null }),
    },
    filters.available && {
      key: 'available',
      label: t('available'),
      clear: () => go({ available: false }),
    },
    filters.open && {
      key: 'open',
      label:
        openToOptions.find(option => option.value === filters.open)?.label ??
        filters.open,
      clear: () => go({ open: null }),
    },
    filters.skill && {
      key: 'skill',
      label: t('chipSkill', { skill: skillLabel ?? filters.skill }),
      clear: () => go({ skill: null }),
    },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[]

  const blocker = count === 0 && total > 0 ? chips.at(-1) : undefined

  return (
    <div className="space-y-4">
      <div
        className={cn(
          'border-border bg-background border border-dashed transition-opacity',
          pending && 'opacity-70'
        )}
      >
        <div className="border-border flex flex-wrap items-center gap-3 border-b border-dashed p-3">
          <div className="relative min-w-[240px] flex-1 sm:max-w-[360px]">
            <label htmlFor="discovery-q" className="sr-only">
              {t('searchLabel')}
            </label>
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              id="discovery-q"
              type="search"
              value={q}
              onChange={event => setQ(event.target.value)}
              placeholder={t('searchPlaceholder')}
              maxLength={80}
              className="h-9 rounded-none pl-9 font-mono text-[13px]"
            />
          </div>
          {fields.length > 0 && (
            <div
              role="group"
              aria-label={t('field')}
              className="flex flex-wrap gap-1.5"
            >
              {fields.map((field, index) => (
                <Toggle
                  key={field.value}
                  on={filters.field === field.value}
                  onClick={() =>
                    go({
                      field: filters.field === field.value ? null : field.value,
                    })
                  }
                >
                  <span className="text-muted-foreground">
                    {String(index + 1).padStart(2, '0')}
                  </span>{' '}
                  {labelOfField(field.value)}{' '}
                  <span className="text-muted-foreground">· {field.total}</span>
                </Toggle>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 p-3">
          {batches.length > 0 && (
            <div
              role="group"
              aria-label={t('batch')}
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="text-muted-foreground mr-1 font-mono text-[10px] tracking-[0.16em] uppercase">
                {t('batch')}
              </span>
              {batches.map(batch => (
                <Toggle
                  key={batch.value}
                  on={filters.batch === batch.value}
                  onClick={() =>
                    go({
                      batch: filters.batch === batch.value ? null : batch.value,
                    })
                  }
                >
                  {batch.value}
                </Toggle>
              ))}
            </div>
          )}
          <Toggle
            on={filters.available}
            onClick={() => go({ available: !filters.available })}
          >
            <span
              aria-hidden="true"
              className="bg-hub mr-1.5 inline-block size-2 align-middle"
            />
            {t('available')}
          </Toggle>
          <label className="flex items-center gap-2">
            <span className="text-muted-foreground font-mono text-[10px] tracking-[0.16em] uppercase">
              {t('openTo')}
            </span>
            <select
              value={filters.open ?? ''}
              onChange={event => go({ open: event.target.value || null })}
              className="border-border bg-background focus-visible:ring-ring/50 h-9 border px-2 font-mono text-[11px] outline-none focus-visible:ring-[3px]"
            >
              <option value="">{t('openToAny')}</option>
              {openToOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <div
            className="ml-auto flex flex-wrap items-center gap-2"
            aria-live="polite"
          >
            {chips.map(chip => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="border-border hover:border-foreground/60 focus-visible:ring-ring/50 flex h-7 items-center gap-1.5 border px-2 font-mono text-[11px] outline-none focus-visible:ring-[3px]"
                aria-label={t('removeFilter', { label: chip.label })}
              >
                {chip.label}
                <X className="size-3" aria-hidden="true" />
              </button>
            ))}
            {chips.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQ('')
                  go(EMPTY)
                }}
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 h-7 px-2 font-mono text-[11px] tracking-wider uppercase underline-offset-4 outline-none hover:underline focus-visible:ring-[3px]"
              >
                {t('clearAll')}
              </button>
            )}
            <span className="text-muted-foreground font-mono text-[11px]">
              {t('results', { count, total })}
            </span>
          </div>
        </div>
      </div>

      {count === 0 && total > 0 && (
        <div className="border-border bg-background flex flex-wrap items-center justify-between gap-3 border border-dashed px-4 py-3 text-sm">
          <span>
            {t('empty')}{' '}
            {blocker && t('emptyBlocker', { label: blocker.label })}
          </span>
          {blocker && (
            <button
              type="button"
              onClick={blocker.clear}
              className="border-border hover:border-foreground/60 focus-visible:ring-ring/50 h-8 border px-3 font-mono text-[11px] tracking-wider uppercase outline-none focus-visible:ring-[3px]"
            >
              {t('removeThis')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Toggle({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'focus-visible:ring-ring/50 h-9 border px-3 font-mono text-[11px] tracking-wider uppercase transition-colors outline-none focus-visible:ring-[3px]',
        on
          ? 'border-foreground bg-foreground text-background'
          : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/50'
      )}
    >
      {children}
    </button>
  )
}

/** Switch between the directory and the universe, keeping the filters. */
export function ViewSwitch({
  view,
  filters,
}: {
  view: DiscoveryView
  filters: FilterState
}) {
  const t = useTranslations('Discovery')
  const query = filterQuery(filters)
  return (
    <nav
      aria-label={t('viewLabel')}
      className="border-border flex border p-0.5"
    >
      {(['universe', 'directory'] as const).map(item => (
        <Link
          key={item}
          href={{ pathname: PATHS[item], query }}
          aria-current={view === item ? 'page' : undefined}
          className={cn(
            'focus-visible:ring-ring/50 flex h-8 items-center px-4 font-mono text-[11px] tracking-wider uppercase outline-none focus-visible:ring-[3px]',
            view === item
              ? 'bg-foreground text-background'
              : 'text-muted-foreground hover:text-foreground',
            item === 'universe' && 'hidden md:flex'
          )}
        >
          {item === 'universe' ? t('viewUniverse') : t('viewDirectory')}
        </Link>
      ))}
    </nav>
  )
}
