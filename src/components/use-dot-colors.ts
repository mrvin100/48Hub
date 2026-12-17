'use client'

import { useTheme } from 'next-themes'

/**
 * Colors for the canvas dot grids, which cannot read CSS variables: quiet
 * dots and the lime accent, darker in light mode to stay visible.
 */
export function useDotColors() {
  const { resolvedTheme } = useTheme()
  return resolvedTheme === 'light'
    ? { base: '#d4d4d8', active: '#4a6600' }
    : { base: '#2a2a30', active: '#c6f432' }
}
