import { isLocale, routing, type Locale } from '@/i18n/routing'

export function localeOr(value: string | null | undefined): Locale {
  return value && isLocale(value) ? value : routing.defaultLocale
}

/** A 48hub path in a locale; the default locale has no prefix (as-needed). */
export function localizedPath(locale: Locale, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`
}
