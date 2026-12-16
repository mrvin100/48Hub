import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-2xl text-center">
        <div className="mb-8">
          {/* 404 Glitch Effect */}
          <h1 className="relative mb-4 font-mono text-9xl font-bold">
            <span className="glitch inline-block">404</span>
          </h1>
          <div className="bg-primary mx-auto mb-8 h-1 w-32" />
          <h2 className="mb-4 text-3xl font-bold">Page Not Found</h2>
          <p className="text-muted-foreground mb-2 text-lg">
            The page you&apos;re looking for doesn&apos;t exist or has been
            moved.
          </p>
          <p className="text-muted-foreground">
            Let&apos;s get you back on track.
          </p>
        </div>

        <div className="mb-12 flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/"
            className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg px-6 py-3 font-medium transition-colors"
          >
            Go Home
          </Link>
          <Link
            href="/blog"
            className="bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-lg px-6 py-3 font-medium transition-colors"
          >
            Browse Blog
          </Link>
          <Link
            href="/projects"
            className="bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-lg px-6 py-3 font-medium transition-colors"
          >
            View Projects
          </Link>
        </div>

        <div className="text-muted-foreground font-mono text-sm">
          <span className="text-primary">&gt;</span> Error code: 404_NOT_FOUND
        </div>
      </div>
    </div>
  )
}
