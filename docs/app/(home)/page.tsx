import Link from 'next/link'

const sections = [
  {
    href: '/docs/getting-started',
    title: 'Getting started',
    text: 'Install 48hub, connect it to 48ID and run it locally.',
  },
  {
    href: '/docs/architecture',
    title: 'Architecture',
    text: 'Modules, their boundaries, data, events and Server Actions.',
  },
  {
    href: '/docs/modules/identity',
    title: 'Modules',
    text: 'What each module owns and the rules it enforces.',
  },
  {
    href: '/docs/operations/deployment',
    title: 'Operations',
    text: 'Deployment on Vercel and Neon, scheduled jobs and checks.',
  },
]

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-16">
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold">
          48hub developer documentation
        </h1>
        <p className="text-fd-muted-foreground max-w-2xl text-lg">
          How the K48 alumni showcase is built, run and changed. Written for the
          teams that maintain it after us.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map(section => (
          <Link
            key={section.href}
            href={section.href}
            className="bg-fd-card hover:bg-fd-accent rounded-xl border p-5 transition-colors"
          >
            <h2 className="font-medium">{section.title}</h2>
            <p className="text-fd-muted-foreground mt-1 text-sm">
              {section.text}
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}
