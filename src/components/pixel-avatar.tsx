import { cn } from '@/lib/utils'

function hash(value: string) {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * A 5×5 mirrored pixel monogram drawn from a seed, such as the handle, so
 * each alumni has the same square everywhere without uploading a photo.
 */
export function PixelAvatar({
  seed,
  size = 40,
  className,
}: {
  seed: string
  size?: number
  className?: string
}) {
  const h = hash(seed)
  const cells: { x: number; y: number; accent: boolean }[] = []
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 3; x++) {
      if (((h >> (y * 3 + x)) & 1) === 0) continue
      const accent = x === 2 && ((h >> (15 + y)) & 1) === 1
      cells.push({ x, y, accent })
      if (x < 2) cells.push({ x: 4 - x, y, accent: false })
    }
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 7 7"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={cn('border-border bg-muted shrink-0 border', className)}
    >
      {cells.map(cell => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + 1}
          y={cell.y + 1}
          width={1}
          height={1}
          className={cell.accent ? 'fill-hub' : 'fill-foreground/85'}
        />
      ))}
    </svg>
  )
}
