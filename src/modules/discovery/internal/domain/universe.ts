/**
 * Layout of the talent universe: one framed region per specialization, one
 * star per alumni inside it. The layout is computed on the server from the
 * index and is the same on every visit, so a shared link shows the same sky.
 */

export interface UniverseInput {
  userId: string
  handle: string
  name: string
  headline: string | null
  specialization: string | null
  batch: string | null
  available: boolean
  matches: boolean
  matricule: string
  city: string | null
  country: string | null
  skills: string[]
  openTo: string[]
  projects: string[]
}

export interface UniverseRegion {
  id: string
  /** Two-digit code shown in the frame, such as 01. */
  code: string
  label: string | null
  /** Position on the stage, in % of its width and height. */
  box: { x: number; y: number; w: number; h: number }
  total: number
  matching: number
}

export interface UniverseStar {
  handle: string
  name: string
  matricule: string
  headline: string | null
  specialization: string | null
  batch: string | null
  city: string | null
  country: string | null
  skills: string[]
  openTo: string[]
  projects: string[]
  available: boolean
  matches: boolean
  region: string
  x: number
  y: number
}

export interface UniverseLayout {
  regions: UniverseRegion[]
  stars: UniverseStar[]
  /** Dashed links between alumni of the same cohort, in drawing order. */
  links: { batch: string; from: [number, number]; to: [number, number] }[]
}

/** Specializations beyond this number share one "other" region. */
export const MAX_REGIONS = 8
export const OTHER_REGION = '__other__'

function hash(value: string): number {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const round = (value: number) => Math.round(value * 100) / 100

/** Places region frames on a grid, columns slightly staggered. */
function regionBoxes(count: number) {
  const cols = count <= 1 ? 1 : count <= 4 ? 2 : count <= 6 ? 3 : 4
  const rows = Math.ceil(count / cols)
  const cellW = 100 / cols
  const cellH = 100 / rows
  return Array.from({ length: count }, (_, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const stagger = cols > 1 ? (col % 2 === 0 ? -1 : 1) * cellH * 0.04 : 0
    const w = cellW * 0.82
    const h = cellH * 0.76
    return {
      x: round(col * cellW + (cellW - w) / 2),
      y: round(
        Math.min(
          100 - h - 2,
          Math.max(4, row * cellH + (cellH - h) / 2 + stagger + 2)
        )
      ),
      w: round(w),
      h: round(h),
    }
  })
}

/**
 * Builds the universe. Regions are ordered by size, biggest first; stars
 * spread on a sunflower spiral inside their region, in an order fixed by a
 * hash of the user id.
 */
export function layoutUniverse(entries: UniverseInput[]): UniverseLayout {
  const bySpecialization = new Map<string | null, UniverseInput[]>()
  for (const entry of entries) {
    const key = entry.specialization?.trim() || null
    bySpecialization.set(key, [...(bySpecialization.get(key) ?? []), entry])
  }

  const named = [...bySpecialization.entries()]
    .filter(([key]) => key !== null)
    .sort((a, b) => b[1].length - a[1].length || a[0]!.localeCompare(b[0]!))
  const kept = named.slice(0, MAX_REGIONS - 1)
  const rest = [
    ...named.slice(MAX_REGIONS - 1).flatMap(([, members]) => members),
    ...(bySpecialization.get(null) ?? []),
  ]
  const groups: [string, string | null, UniverseInput[]][] = kept.map(
    ([label, members]) => [label!, label, members]
  )
  if (rest.length > 0) groups.push([OTHER_REGION, null, rest])

  const boxes = regionBoxes(groups.length)
  const regions: UniverseRegion[] = []
  const stars: UniverseStar[] = []

  groups.forEach(([id, label, members], index) => {
    const box = boxes[index]
    regions.push({
      id,
      code: String(index + 1).padStart(2, '0'),
      label,
      box,
      total: members.length,
      matching: members.filter(member => member.matches).length,
    })

    const ordered = [...members].sort(
      (a, b) =>
        hash(a.userId) - hash(b.userId) || a.handle.localeCompare(b.handle)
    )
    ordered.forEach((member, i) => {
      const t = ordered.length === 1 ? 0 : Math.sqrt((i + 0.5) / ordered.length)
      const angle = i * 2.399963 + (hash(id) % 628) / 100
      const fx = 0.5 + 0.42 * t * Math.cos(angle)
      const fy = 0.5 + 0.4 * t * Math.sin(angle)
      stars.push({
        handle: member.handle,
        name: member.name,
        matricule: member.matricule,
        headline: member.headline,
        specialization: member.specialization,
        batch: member.batch,
        city: member.city,
        country: member.country,
        skills: member.skills,
        openTo: member.openTo,
        projects: member.projects,
        available: member.available,
        matches: member.matches,
        region: id,
        x: round(box.x + fx * box.w),
        y: round(box.y + fy * box.h),
      })
    })
  })

  const byBatch = new Map<string, UniverseStar[]>()
  for (const star of stars) {
    if (!star.batch) continue
    byBatch.set(star.batch, [...(byBatch.get(star.batch) ?? []), star])
  }
  const links = [...byBatch.entries()].flatMap(([batch, members]) => {
    const path = [...members].sort((a, b) => a.x - b.x || a.y - b.y)
    return path.slice(1).map((star, i) => ({
      batch,
      from: [path[i].x, path[i].y] as [number, number],
      to: [star.x, star.y] as [number, number],
    }))
  })

  return { regions, stars, links }
}
