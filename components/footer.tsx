'use client'

import {
  Mail,
  ExternalLink,
  Users,
  Github,
  Linkedin,
  MapPin,
} from 'lucide-react'
import { useTranslations } from 'next-intl'

export function Footer() {
  const t = useTranslations('Footer')

  const socialLinks = [
    {
      label: 'Email',
      href: 'mailto:mailtoteam48@gmail.com',
      handle: 'mailtoteam48@gmail.com',
      icon: Mail,
    },
    {
      label: 'GitHub',
      href: 'https://github.com/mrvin100/48Hub',
      handle: '48Hub Repository',
      icon: Github,
    },
    {
      label: 'KFOKAM48',
      href: 'https://kfokam48.org',
      handle: 'Visit KFOKAM48',
      icon: ExternalLink,
    },
    {
      label: 'PKFokam Institute',
      href: 'https://pkfinstitute.com',
      handle: 'PKFokam Institute',
      icon: ExternalLink,
    },
  ]

  return (
    <footer
      id="connect"
      className="border-border/30 border-t px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-12 sm:gap-16 lg:grid-cols-2">
          {/* Left column */}
          <div className="animate-fade-in-up space-y-6 sm:space-y-8">
            <div className="space-y-3">
              <p className="text-primary font-mono text-xs tracking-[0.25em] uppercase sm:tracking-[0.35em]">
                Contact
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">
                {'Plateforme officielle '}
                <span className="from-primary/50 to-accent bg-gradient-to-l bg-clip-text text-transparent">
                  KFOKAM48
                </span>
              </h2>
            </div>
            <p className="text-muted-foreground max-w-md text-base leading-relaxed sm:text-lg">
              {t('description')}
            </p>

            <div className="pt-2">
              <a
                href="mailto:mailtoteam48@gmail.com"
                className="group border-primary bg-primary/10 text-primary hover:text-primary-foreground relative inline-flex w-full items-center justify-center gap-3 overflow-hidden rounded-xl border px-8 py-4 font-mono text-sm transition-all duration-500 active:scale-[0.98] sm:w-auto sm:py-4"
              >
                <span className="relative z-10">Contact Us</span>
                <span className="relative z-10 transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
                <span className="bg-primary absolute inset-0 -translate-x-full transition-transform duration-500 group-hover:translate-x-0" />
              </a>
            </div>
          </div>

          {/* Right column - Links */}
          <div className="animate-fade-in-up stagger-2 space-y-6 lg:text-right">
            <p className="text-muted-foreground font-mono text-xs tracking-[0.25em] uppercase sm:tracking-[0.35em]">
              Find us elsewhere
            </p>
            <div className="space-y-2">
              {socialLinks.map((link, index) => (
                <a
                  key={link.label}
                  href={link.href}
                  target={link.label !== 'Email' ? '_blank' : undefined}
                  rel={
                    link.label !== 'Email' ? 'noopener noreferrer' : undefined
                  }
                  className="group active:bg-secondary/30 hover:border-border/50 hover:bg-card/50 glass animate-fade-in flex items-center justify-between gap-4 rounded-xl border border-transparent p-4 transition-all duration-300 lg:flex-row-reverse"
                  style={{ animationDelay: `${index * 100 + 400}ms` }}
                >
                  <div className="flex items-center gap-3 lg:flex-row-reverse">
                    <link.icon className="text-muted-foreground group-hover:text-primary h-5 w-5 transition-all duration-300 group-hover:scale-110" />
                    <span className="group-hover:text-gradient font-mono text-sm font-medium transition-colors">
                      {link.label}
                    </span>
                    {link.label !== 'Email' && (
                      <ExternalLink className="text-muted-foreground/50 h-3 w-3 opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100" />
                    )}
                  </div>
                  <span className="text-muted-foreground truncate font-mono text-xs">
                    {link.handle}
                  </span>
                </a>
              ))}

              {/* Contact Location */}
              <div
                className="glass animate-fade-in flex items-center gap-3 rounded-xl border border-transparent p-4 lg:flex-row-reverse"
                style={{
                  animationDelay: `${socialLinks.length * 100 + 400}ms`,
                }}
              >
                <div className="flex items-center gap-3 lg:flex-row-reverse">
                  <MapPin className="text-muted-foreground h-5 w-5" />
                  <span className="font-mono text-sm font-medium">
                    Location
                  </span>
                </div>
                <span className="text-muted-foreground truncate font-mono text-xs">
                  Tradex Emana, Yaounde Cameroon
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-border/30 animate-fade-in stagger-4 mt-16 flex flex-col items-center justify-between gap-6 border-t pt-8 sm:mt-20 sm:flex-row sm:pt-10">
          <div className="text-muted-foreground flex items-center gap-2.5 font-mono text-xs">
            <span className="relative flex h-2 w-2">
              <span className="bg-primary absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
              <span className="bg-primary relative inline-flex h-2 w-2 rounded-full" />
            </span>
            <span>Forged with</span>
            <Users className="text-destructive h-3.5 w-3.5 animate-pulse" />
            <span>& code</span>
          </div>

          <div className="flex items-center gap-4">
            {socialLinks.map(link => (
              <a
                key={link.label}
                href={link.href}
                target={link.label !== 'Email' ? '_blank' : undefined}
                rel={link.label !== 'Email' ? 'noopener noreferrer' : undefined}
                aria-label={link.label}
                className="text-muted-foreground/50 hover:text-primary transition-all duration-300 hover:scale-110"
              >
                <link.icon className="h-5 w-5" />
              </a>
            ))}
          </div>

          <p className="text-muted-foreground text-center font-mono text-xs sm:text-right">
            © {new Date().getFullYear()} 48HUB — {t('copyright')}
          </p>
        </div>
      </div>
    </footer>
  )
}
