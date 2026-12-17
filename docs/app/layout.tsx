import { RootProvider } from 'fumadocs-ui/provider/next'
import type { Metadata } from 'next'
import './global.css'

export const metadata: Metadata = {
  title: {
    template: '%s | 48hub docs',
    default: '48hub docs',
  },
  description: 'Developer documentation of 48hub, the K48 alumni showcase.',
}

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  )
}
