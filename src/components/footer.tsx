import { useTranslations } from 'next-intl'
import { ArrowUpRight, Mail, MapPin } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { NdopBand } from './ndop-band'
import { contactEmail } from '@/lib/contact-email'

const EXTERNAL = [
  { key: 'kfokam48', href: 'https://kfokam48.org' },
  { key: 'pkfokam', href: 'https://pkfinstitute.com' },
  { key: 'github', href: 'https://github.com/mrvin100/48Hub' },
] as const

export function Footer() {
  const t = useTranslations('Footer')
  const year = new Date().getFullYear()

  return (
    <footer className="border-border border-t border-dashed px-4 pb-14 sm:px-6">
      <NdopBand className="-mx-4 mb-12 sm:-mx-6" />
      <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <p className="font-mono text-sm">
            48<span className="text-hub-ink font-semibold">hub</span>
          </p>
          <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
            {t('description')}
          </p>
        </div>

        <FooterColumn title={t('explore')}>
          <li>
            <Link href="/alumni" className="hover:text-foreground">
              {t('directory')}
            </Link>
          </li>
          <li>
            <Link href="/universe" className="hover:text-foreground">
              {t('universe')}
            </Link>
          </li>
        </FooterColumn>

        <FooterColumn title={t('alumni')}>
          <li>
            <Link href="/login" className="hover:text-foreground">
              {t('signIn')}
            </Link>
          </li>
          <li>
            <Link href="/me" className="hover:text-foreground">
              {t('mySpace')}
            </Link>
          </li>
        </FooterColumn>

        <FooterColumn title={t('k48')}>
          {EXTERNAL.map(link => (
            <li key={link.key}>
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground inline-flex items-center gap-1"
              >
                {t(link.key)}
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </li>
          ))}
        </FooterColumn>
      </div>

      <div className="border-border text-muted-foreground mx-auto mt-12 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-dashed pt-6 font-mono text-[11px]">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>{t('copyright', { year })}</span>
          <Link
            href="/privacy"
            className="hover:text-foreground underline-offset-4 hover:underline"
          >
            {t('privacy')}
          </Link>
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a
            href={`mailto:${contactEmail()}`}
            className="hover:text-foreground inline-flex items-center gap-1.5"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {contactEmail()}
          </a>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {t('location')}
          </span>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div>
      <h2 className="font-mono text-[11px] tracking-[0.2em] uppercase">
        {title}
      </h2>
      <ul className="text-muted-foreground mt-4 space-y-2.5 text-sm">
        {children}
      </ul>
    </div>
  )
}
