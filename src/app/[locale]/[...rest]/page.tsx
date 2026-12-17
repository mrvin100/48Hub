import { notFound } from 'next/navigation'

/**
 * Any address no page matches: renders the localized 404 inside the site
 * layout, instead of the bare default one.
 */
export default function CatchAllPage() {
  notFound()
}
