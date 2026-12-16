'use client'

import DotGrid from '@/components/rb/DotGrid'

/**
 * The dot grid behind the home hero. Decorative only: hidden from
 * assistive technology, still with reduced motion, and paused off screen
 * by the component itself.
 */
export function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <DotGrid
        className="pointer-events-auto absolute inset-0"
        dotSize={2}
        gap={16}
        baseColor="#3a3a42"
        activeColor="#c6f432"
        proximity={120}
        shockRadius={200}
        shockStrength={3}
        glow={0.35}
        opacity={0.7}
      />
      <div className="from-background via-background/40 to-background absolute inset-0 bg-gradient-to-b" />
    </div>
  )
}
