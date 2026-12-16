import { describe, expect, it } from 'vitest'
import { filtersToParams, fold, parseFilters, searchTerms } from './filters'

describe('fold and searchTerms', () => {
  it('ignores case and accents', () => {
    expect(fold('  Yaoundé   CAMEROUN ')).toBe('yaounde cameroun')
  })

  it('keeps up to five distinct words of two letters or more', () => {
    expect(searchTerms('Java java a Spring Kafka Go Rust Elixir')).toEqual([
      'java',
      'spring',
      'kafka',
      'go',
      'rust',
    ])
    expect(searchTerms(null)).toEqual([])
  })
})

describe('parseFilters', () => {
  it('reads the address parameters', () => {
    expect(
      parseFilters({
        q: ' react ',
        field: 'Software engineering',
        batch: 'B2',
        available: '1',
        open: 'jobs',
        skill: 'nodejs',
        page: '3',
      })
    ).toEqual({
      q: 'react',
      field: 'Software engineering',
      batch: 'B2',
      available: true,
      open: 'jobs',
      skill: 'nodejs',
      page: 3,
    })
  })

  it('ignores what it cannot read instead of failing', () => {
    expect(
      parseFilters({ q: ['a', 'b'], page: 'x', available: 'yes', batch: '' })
    ).toEqual({
      q: 'a',
      field: null,
      batch: null,
      available: false,
      open: null,
      skill: null,
      page: 1,
    })
    expect(parseFilters({ q: 'x'.repeat(200) }).q).toBeNull()
  })

  it('writes the same filters back without the empty ones', () => {
    const filters = parseFilters({ q: 'go', available: '1', page: '1' })
    expect(filtersToParams(filters).toString()).toBe('q=go&available=1')
  })
})
