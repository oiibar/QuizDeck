import { describe, expect, it } from 'vitest'
import {
  LIMITS,
  hasErrors,
  moveItem,
  newCard,
  toDeckInput,
  validateDeck,
} from '../../utils/deck-form'

const form = (overrides: Partial<Parameters<typeof validateDeck>[0]> = {}) => ({
  title: 'Deck',
  description: '',
  isPublic: false,
  cards: [newCard({ question: 'q', answer: 'a' })],
  ...overrides,
})

describe('validateDeck', () => {
  it('accepts a valid deck', () => {
    expect(hasErrors(validateDeck(form()))).toBe(false)
  })

  it('requires a title', () => {
    expect(validateDeck(form({ title: '   ' })).title).toBe('Title is required')
  })

  it('enforces the title length limit', () => {
    expect(validateDeck(form({ title: 'x'.repeat(LIMITS.title + 1) })).title).toMatch(/exceed/)
  })

  it('ignores completely empty rows but requires at least one card', () => {
    expect(validateDeck(form({ cards: [newCard(), newCard()] })).cards).toMatch(/at least one/)
    const ok = validateDeck(form({ cards: [newCard({ question: 'q', answer: 'a' }), newCard()] }))
    expect(hasErrors(ok)).toBe(false)
  })

  it('flags half-filled cards', () => {
    const half = newCard({ question: 'q' })
    const errors = validateDeck(form({ cards: [half] }))
    expect(errors.card[half.key]).toEqual({ answer: 'Definition is required' })
  })
})

describe('toDeckInput', () => {
  it('trims fields and drops empty rows', () => {
    const input = toDeckInput(
      form({ title: '  T  ', cards: [newCard({ question: ' q ', answer: ' a ' }), newCard()] }),
    )
    expect(input).toEqual({
      title: 'T',
      description: '',
      isPublic: false,
      cards: [{ question: 'q', answer: 'a' }],
    })
  })
})

describe('moveItem', () => {
  it('moves an item and ignores out-of-range moves', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(moveItem(['a', 'b'], 0, 5)).toEqual(['a', 'b'])
  })
})
