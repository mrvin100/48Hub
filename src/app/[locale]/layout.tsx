import type React from 'react'
import { NextIntlClientProvider } from 'next-intl'
import type { Metadata } from 'next'
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from 'next-intl/server'
import { notFound } from 'next/navigation'
import { isLocale, routing } from '@/i18n/routing'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { siteUrl } from '@/app/_seo/site'
import { StructuredData } from './structured-data'
import './globals.css'

// Configure fonts with proper options
const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
})
const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
})

export function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({
    locale: isLocale(locale) ? locale : routing.defaultLocale,
    namespace: 'Home',
  })
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t('metaTitle'), template: '%s | 48hub' },
    description: t('metaDescription'),
    applicationName: '48hub',
    creator: 'KFOKAM48',
    publisher: 'KFOKAM48',
    openGraph: {
      type: 'website',
      siteName: '48hub',
      locale: locale === 'fr' ? 'fr_FR' : 'en_US',
      alternateLocale: locale === 'fr' ? ['en_US'] : ['fr_FR'],
      title: t('metaTitle'),
      description: t('metaDescription'),
      images: [
        { url: '/og-image.png', width: 1200, height: 630, alt: '48hub' },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('metaTitle'),
      description: t('metaDescription'),
      images: ['/og-image.png'],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
    },
    icons: {
      icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
      apple: '/apple-icon.png',
    },
    manifest: '/site.webmanifest',
    verification: { google: 'LBZPSvVcWOuzadl2yzjdnfKY0u7GlVgML03aCZfwL24' },
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params

  // Ensure that the incoming `locale` is valid
  if (!isLocale(locale)) {
    notFound()
  }
  // Lets pages that read nothing per request be rendered statically.
  setRequestLocale(locale)

  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages()
  const skipLabel = (await getTranslations('Header'))('skipToContent')

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geist.variable} ${geistMono.variable}`}
    >
      <head>
        <StructuredData />
      </head>
      <body className="font-sans antialiased">
        <NextIntlClientProvider messages={messages}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem={true}
            storageKey="theme-mode"
          >
            <a
              href="#main"
              className="bg-hub text-hub-foreground sr-only z-[60] rounded-sm px-4 py-2 font-mono text-xs uppercase focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
            >
              {skipLabel}
            </a>
            <div className="relative min-h-screen overflow-x-clip">
              <Header />
              {children}
              <Footer />
            </div>
          </ThemeProvider>
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  )
}
