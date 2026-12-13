import { describe, expect, it } from 'vitest'
import { drawAssignments } from '../supabase/functions/_shared/draw'
import { safeUrl } from '../src/lib/utils'

describe('Secret Santa matching', () => {
  it('gives and receives exactly once, never self, across group sizes', () => {
    for (let n = 3; n <= 80; n++) {
      const members = Array.from({ length: n }, (_, i) => ({ id: `elf-${i}` }))
      for (let trial = 0; trial < 5; trial++) {
        const pairs = drawAssignments(members, [])
        expect(pairs).toHaveLength(n)
        expect(new Set(pairs.map((p) => p.giverId)).size).toBe(n)
        expect(new Set(pairs.map((p) => p.receiverId)).size).toBe(n)
        expect(pairs.every((p) => p.giverId !== p.receiverId)).toBe(true)
      }
    }
  })
  it('finds the only valid cycle when nearly every edge is excluded', () => {
    const members = Array.from({ length: 15 }, (_, i) => ({ id: String(i) }))
    const exclusions = members.flatMap((m, i) =>
      members
        .filter((_, j) => j !== (i + 1) % 15)
        .map((r) => ({ giverId: m.id, receiverId: r.id })),
    )
    for (let trial = 0; trial < 30; trial++) {
      const pairs = drawAssignments(members, exclusions)
      expect(pairs.every((p) => Number(p.receiverId) === (Number(p.giverId) + 1) % 15)).toBe(true)
    }
  })
  it('detects an impossible matching even if every giver has an option', () => {
    const members = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
    expect(() =>
      drawAssignments(members, [
        { giverId: 'a', receiverId: 'b' },
        { giverId: 'b', receiverId: 'a' },
      ]),
    ).toThrow('esclusioni')
  })
  it('enforces group limits and unique identities', () => {
    expect(() => drawAssignments([{ id: 'a' }, { id: 'b' }], [])).toThrow('almeno 3')
    expect(() => drawAssignments([{ id: 'a' }, { id: 'a' }, { id: 'b' }], [])).toThrow('non valido')
    expect(() =>
      drawAssignments(
        Array.from({ length: 81 }, (_, i) => ({ id: String(i) })),
        [],
      ),
    ).toThrow('80')
  })
})
describe('wishlist links', () => {
  it('accepts web links and rejects executable and malformed links', () => {
    expect(safeUrl('https://example.com/gift')).toBe('https://example.com/gift')
    for (const value of [
      'javascript:alert(1)',
      'data:text/html,test',
      'file:///c:/secret',
      '/relative',
      'not a url',
      '',
    ])
      expect(safeUrl(value)).toBeNull()
  })
})
