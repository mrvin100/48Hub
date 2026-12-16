import { describe, expect, it } from 'vitest'
import {
  MAX_REGIONS,
  OTHER_REGION,
  layoutUniverse,
  type UniverseInput,
} from './universe'

const alumni = (
  i: number,
  specialization: string | null,
  batch = 'B1'
): UniverseInput => ({
  userId: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
  handle: `alumni-${i}`,
  name: `Alumni ${i}`,
  headline: null,
  specialization,
  batch,
  available: i % 2 === 0,
  matches: i % 3 !== 0,
  matricule: `K48-B1-${i}`,
  city: null,
  country: null,
  skills: [],
  openTo: [],
  projects: [],
})

describe('layoutUniverse', () => {
  it('gives each specialization a region, biggest first', () => {
    const layout = layoutUniverse([
      alumni(1, 'Data'),
      alumni(2, 'Web'),
      alumni(3, 'Web'),
    ])
    expect(
      layout.regions.map(region => [region.code, region.label, region.total])
    ).toEqual([
      ['01', 'Web', 2],
      ['02', 'Data', 1],
    ])
  })

  it('keeps every star inside its region', () => {
    const entries = Array.from({ length: 60 }, (_, i) =>
      alumni(i, i % 2 ? 'Web' : 'Data')
    )
    const layout = layoutUniverse(entries)
    for (const star of layout.stars) {
      const { box } = layout.regions.find(region => region.id === star.region)!
      expect(star.x).toBeGreaterThanOrEqual(box.x)
      expect(star.x).toBeLessThanOrEqual(box.x + box.w)
      expect(star.y).toBeGreaterThanOrEqual(box.y)
      expect(star.y).toBeLessThanOrEqual(box.y + box.h)
    }
  })

  it('is the same on every call', () => {
    const entries = [alumni(1, 'Web'), alumni(2, 'Web'), alumni(3, 'Data')]
    expect(layoutUniverse(entries)).toEqual(
      layoutUniverse([...entries].reverse())
    )
  })

  it('groups small specializations and missing ones in one region', () => {
    const entries = Array.from({ length: MAX_REGIONS + 2 }, (_, i) =>
      alumni(i, `Field ${i}`)
    )
    entries.push(alumni(99, null))
    const layout = layoutUniverse(entries)
    expect(layout.regions).toHaveLength(MAX_REGIONS)
    const other = layout.regions.at(-1)!
    expect(other.id).toBe(OTHER_REGION)
    expect(other.label).toBeNull()
    expect(other.total).toBe(4)
  })

  it('counts matching alumni and links cohorts', () => {
    const layout = layoutUniverse([
      alumni(1, 'Web', 'B1'),
      alumni(2, 'Web', 'B1'),
      alumni(3, 'Web', 'B2'),
    ])
    expect(layout.regions[0].matching).toBe(2)
    expect(layout.links).toHaveLength(1)
    expect(layout.links[0].batch).toBe('B1')
  })
})
