import { cn } from '@/lib/utils'

/**
 * A strip of dots drawn after the geometric motifs of Ndop cloth, the
 * indigo textile of the Cameroon Grassfields: lozenges and crosses between
 * two dotted edges. It drifts slowly sideways, stops when the visitor asks
 * for reduced motion, and is hidden from assistive technology.
 */
const STEP = 4
const TILE = { cols: 14, rows: 10 }
const WIDTH = TILE.cols * STEP * 2

type Dot = { x: number; y: number; accent?: boolean }

function tileDots(offset: number, kind: 'lozenge' | 'cross'): Dot[] {
  const dots: Dot[] = []
  const cx = 7
  const cy = 5
  for (let x = 0; x < TILE.cols; x++) {
    dots.push({ x: offset + x, y: 0 }, { x: offset + x, y: TILE.rows - 1 })
  }
  if (kind === 'lozenge') {
    for (let x = 0; x < TILE.cols; x++) {
      for (let y = 1; y < TILE.rows - 1; y++) {
        const d = Math.abs(x - cx) + Math.abs(y - cy)
        if (d === 3) dots.push({ x: offset + x, y })
      }
    }
    dots.push({ x: offset + cx, y: cy, accent: true })
  } else {
    for (let i = -2; i <= 2; i++) {
      if (i !== 0) {
        dots.push({ x: offset + cx + i, y: cy }, { x: offset + cx, y: cy + i })
      }
    }
    dots.push({ x: offset + cx, y: cy, accent: true })
    for (const [dx, dy] of [
      [-4, -3],
      [4, -3],
      [-4, 3],
      [4, 3],
    ]) {
      dots.push({ x: offset + cx + dx, y: cy + dy })
    }
  }
  return dots
}

const DOTS = [...tileDots(0, 'lozenge'), ...tileDots(TILE.cols, 'cross')]

export function NdopBand({ className }: { className?: string }) {
  const id = 'ndop-motif'
  const height = TILE.rows * STEP
  return (
    <div
      aria-hidden="true"
      className={cn(
        'text-foreground/25 pointer-events-none overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_15%,black_85%,transparent)]',
        className
      )}
      style={{ height }}
    >
      <svg
        className="ndop-drift block h-full"
        style={{ width: `calc(100% + ${WIDTH}px)` }}
        role="presentation"
      >
        <defs>
          <pattern
            id={id}
            width={WIDTH}
            height={height}
            patternUnits="userSpaceOnUse"
          >
            {DOTS.map((dot, index) => (
              <circle
                key={index}
                cx={dot.x * STEP + STEP / 2}
                cy={dot.y * STEP + STEP / 2}
                r={dot.accent ? 1.4 : 1}
                fill={dot.accent ? 'var(--hub-ink)' : 'currentColor'}
              />
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  )
}

export const NDOP_TILE_WIDTH = WIDTH
