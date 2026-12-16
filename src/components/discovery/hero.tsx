import { getTranslations } from 'next-intl/server'
import { cn } from '@/lib/utils'

/** Title, short introduction and the size of the alumni index. */
export async function DiscoveryHero({
  stats,
  children,
}: {
  stats: { alumni: number; cohorts: number; countries: number }
  children?: React.ReactNode
}) {
  const t = await getTranslations('Discovery')
  const items = [
    { key: 'alumni', value: stats.alumni },
    { key: 'cohorts', value: stats.cohorts },
    { key: 'countries', value: stats.countries },
  ] as const

  return (
    <div className="flex flex-wrap items-end justify-between gap-8">
      <div className="max-w-[640px]">
        <p className="text-hub-ink font-mono text-[11px] tracking-[0.2em] uppercase">
          {t('eyebrow')}
        </p>
        <h1 className="mt-4 text-[clamp(34px,5vw,56px)] leading-[1.02] font-semibold tracking-[-0.035em]">
          {t('titleLead')}
          <br />
          <span className="text-muted-foreground">{t('titleRest')}</span>
        </h1>
        <p className="text-muted-foreground mt-5 max-w-[560px] text-[15px] leading-relaxed">
          {t('intro')}
        </p>
      </div>
      <div className="flex flex-col items-end gap-4">
        {children}
        <dl className="border-border bg-background grid grid-cols-3 border">
          {items.map((item, index) => (
            <div
              key={item.key}
              className={cn('px-5 py-4', index > 0 && 'border-border border-l')}
            >
              <dt className="text-muted-foreground font-mono text-[10px] tracking-[0.16em] uppercase">
                {t(`stats.${item.key}`)}
              </dt>
              <dd className="mt-2 font-mono text-2xl tabular-nums">
                {String(item.value).padStart(3, '0')}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
