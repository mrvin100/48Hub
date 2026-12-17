import { siteUrl } from '@/app/_seo/site'
import { contactEmail } from '@/lib/contact-email'

/** JSON for a script tag, with < escaped so no value can close it. */
const jsonLd = (value: unknown) =>
  JSON.stringify(value).replace(/</g, '\\u003c')

export function StructuredData() {
  const baseUrl = siteUrl()

  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${baseUrl}/#organization`,
    name: '48hub',
    alternateName: ['48hub Alumni Network', 'KFOKAM48 Alumni Platform'],
    description:
      'The showcase of KFOKAM48 alumni: profiles verified by 48ID, their skills and their projects, with contact through 48hub.',
    url: baseUrl,
    logo: `${baseUrl}/icon.svg`,
    foundingDate: '2024',
    sameAs: ['https://kfokam48.org', 'https://github.com/mrvin100/48Hub'],
    parentOrganization: {
      '@type': 'Organization',
      name: 'PKFokam Institute of Excellence',
      url: 'https://pkfinstitute.com/',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Yaounde',
      addressRegion: 'Emana',
      streetAddress: 'Tradex Emana',
      addressCountry: 'CM',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Support',
      email: contactEmail(),
      areaServed: 'Africa',
      availableLanguage: ['English', 'French'],
    },
  }

  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    name: '48hub - Alumni Identity Network',
    alternateName: '48hub',
    url: baseUrl,
    description:
      'Find KFOKAM48 alumni verified by 48ID, explore their skills and projects, and contact them through 48hub.',
    publisher: {
      '@id': `${baseUrl}/#organization`,
    },
    inLanguage: ['en-US', 'fr-FR'],
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/alumni?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }

  const educationalOrganization = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: 'KFOKAM48',
    alternateName: 'K48',
    description:
      'First free intensive developer training school in Cameroon based on peer-to-peer learning. Inspired by École 42.',
    url: 'https://kfokam48.org',
    parentOrganization: {
      '@type': 'Organization',
      name: 'PKFokam Institute of Excellence',
      url: 'https://pkfinstitute.com/',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Yaounde',
      addressCountry: 'CM',
    },
    courseMode: 'full-time',
    educationalCredentialAwarded: 'Developer Certificate',
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(organization) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(website) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(educationalOrganization),
        }}
      />
    </>
  )
}
