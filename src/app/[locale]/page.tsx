import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import {
  ArrowRight,
  BookOpen,
  Zap,
  Users,
  Target,
  Award,
  Shield,
} from 'lucide-react'

export const metadata = {
  title:
    'Home - Verify KFOKAM48 Alumni | Search Student Profiles | 48hub Portal',
  description:
    "Official KFOKAM48 alumni platform. Search and discover verified student profiles, check matricule authenticity, explore tech projects. Sign in to your 48hub student portal. Learn about PKFokam Institute of Excellence - Cameroon's first free intensive developer training school based on peer-to-peer learning.",
  alternates: {
    canonical: '/',
    languages: {
      en: '/en',
      fr: '/fr',
    },
  },
}

export default function Home() {
  const t = useTranslations('HomePage')

  return (
    <main className="pt-32 sm:pt-40">
      {/* Hero Section */}
      <section className="px-4 py-20 sm:px-6 sm:py-32">
        <div className="mx-auto max-w-5xl">
          <div className="animate-fade-in-up space-y-8">
            {/* Badge */}
            <div className="flex items-center justify-center">
              <div className="border-primary/30 bg-primary/5 inline-flex items-center gap-2 rounded-full border px-4 py-2 backdrop-blur-sm">
                <div className="bg-primary flex h-2 w-2 animate-pulse rounded-full" />
                <span className="text-primary font-mono text-xs tracking-widest uppercase">
                  Plateforme Officielle
                </span>
              </div>
            </div>

            {/* Main Heading */}
            <div className="space-y-6 text-center">
              <h1 className="text-5xl font-bold tracking-tight text-balance sm:text-6xl lg:text-7xl">
                {t('title')}
              </h1>

              <p className="text-muted-foreground mx-auto max-w-2xl text-lg leading-relaxed text-balance sm:text-xl">
                {t('subtitle')}
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/login">
                <Button size="lg" className="gap-2">
                  {t('cta1')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="#about">
                <Button size="lg" variant="outline">
                  {t('cta2')}
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 pt-8 sm:gap-8">
              <div className="text-center">
                <div className="text-primary text-2xl font-bold sm:text-3xl">
                  {t('stat1')}
                </div>
                <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
                  Formation Gratuite
                </p>
              </div>
              <div className="text-center">
                <div className="text-primary text-2xl font-bold sm:text-3xl">
                  {t('stat2')}
                </div>
                <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
                  Campus Ouvert
                </p>
              </div>
              <div className="text-center">
                <div className="text-primary text-2xl font-bold sm:text-3xl">
                  {t('stat3')}
                </div>
                <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
                  Mois de Formation
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="border-border/50 border-t px-4 py-20 sm:px-6 sm:py-32"
      >
        <div className="mx-auto max-w-5xl">
          <div className="space-y-16">
            {/* Section Header */}
            <div className="animate-fade-in-up space-y-4 text-center">
              <p className="text-primary font-mono text-xs tracking-widest uppercase">
                Features
              </p>
              <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
                {t('featuresTitle')}
              </h2>
              <p className="text-muted-foreground mx-auto max-w-2xl">
                {t('featuresSubtitle')}
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  {
                    icon: Shield,
                    titleKey: 'feature1Title',
                    descKey: 'feature1Desc',
                  },
                  {
                    icon: Users,
                    titleKey: 'feature2Title',
                    descKey: 'feature2Desc',
                  },
                  {
                    icon: BookOpen,
                    titleKey: 'feature3Title',
                    descKey: 'feature3Desc',
                  },
                  {
                    icon: Target,
                    titleKey: 'feature4Title',
                    descKey: 'feature4Desc',
                  },
                  {
                    icon: Award,
                    titleKey: 'feature5Title',
                    descKey: 'feature5Desc',
                  },
                  {
                    icon: Zap,
                    titleKey: 'feature6Title',
                    descKey: 'feature6Desc',
                  },
                ] as const
              ).map(feature => (
                <div
                  key={feature.titleKey}
                  className="group border-border/50 bg-card/50 hover:border-primary/50 hover:shadow-primary/5 relative rounded-2xl border p-8 backdrop-blur-sm transition-all hover:shadow-lg"
                >
                  <div className="bg-primary/10 text-primary mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl transition-transform group-hover:scale-110">
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold">
                      {t(feature.titleKey)}
                    </h3>
                    <p className="text-muted-foreground text-sm">
                      {t(feature.descKey)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section
        id="about"
        className="border-border/50 border-t px-4 py-20 sm:px-6 sm:py-32"
      >
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            {/* Content */}
            <div className="space-y-8">
              <div className="space-y-4">
                <p className="text-primary font-mono text-xs tracking-widest uppercase">
                  À Propos
                </p>
                <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
                  {t('aboutTitle')}
                </h2>
              </div>

              <div className="text-muted-foreground space-y-6 leading-relaxed">
                <p>{t('aboutP1')}</p>
                <p>{t('aboutP2')}</p>
                <p>{t('aboutP3')}</p>
                <p className="text-foreground font-medium">{t('about48hub')}</p>
              </div>

              <div className="flex flex-wrap gap-4">
                <Link href="/login">
                  <Button size="lg" className="gap-2">
                    Commencer
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a
                  href="https://kfokam48.org"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button size="lg" variant="outline">
                    {t('aboutLink')}
                  </Button>
                </a>
              </div>
            </div>

            {/* Visual Element */}
            <div className="relative flex items-center justify-center">
              <div className="border-primary/30 from-primary/10 to-accent/10 relative flex h-64 w-64 items-center justify-center rounded-2xl border-2 bg-gradient-to-br backdrop-blur-sm sm:h-80 sm:w-80">
                <span className="text-primary/80 font-mono text-8xl font-bold sm:text-9xl">
                  K48
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
