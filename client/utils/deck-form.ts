import type { Card, DeckInput } from '~/types/api'

/** Limits mirror the API's validation (server/src/decks/dto/deck.dto.ts). */
export const LIMITS = {
  title: 120,
  description: 500,
  cardText: 1000,
  cards: 500,
} as const

export interface EditableCard extends Card {
  /** Client-only stable key for list rendering and reordering. */
  key: string
}

export interface DeckFormErrors {
  title?: string
  description?: string
  cards?: string
  /** Per-card errors keyed by EditableCard.key. */
  card: Record<string, { question?: string; answer?: string }>
}

let keySeq = 0
export const newCard = (card: Partial<Card> = {}): EditableCard => ({
  key: `c${Date.now().toString(36)}${(keySeq++).toString(36)}`,
  question: card.question ?? '',
  answer: card.answer ?? '',
})

const isBlank = (card: Card) => !card.question.trim() && !card.answer.trim()

/**
 * Client-side validation for fast feedback. The server validates again and
 * remains the authority. Completely empty rows are ignored rather than
 * flagged, so a trailing blank card never blocks saving.
 */
export function validateDeck(form: {
  title: string
  description: string
  cards: EditableCard[]
}): DeckFormErrors {
  const errors: DeckFormErrors = { card: {} }
  const title = form.title.trim()

  if (!title) errors.title = 'Title is required'
  else if (title.length > LIMITS.title)
    errors.title = `Title must not exceed ${LIMITS.title} characters`

  if (form.description.length > LIMITS.description) {
    errors.description = `Description must not exceed ${LIMITS.description} characters`
  }

  const filled = form.cards.filter((c) => !isBlank(c))
  if (filled.length === 0) errors.cards = 'Add at least one card with a term and a definition'
  if (filled.length > LIMITS.cards) errors.cards = `A deck can hold at most ${LIMITS.cards} cards`

  for (const card of filled) {
    const err: { question?: string; answer?: string } = {}
    if (!card.question.trim()) err.question = 'Term is required'
    else if (card.question.length > LIMITS.cardText) err.question = 'Term is too long'
    if (!card.answer.trim()) err.answer = 'Definition is required'
    else if (card.answer.length > LIMITS.cardText) err.answer = 'Definition is too long'
    if (err.question || err.answer) errors.card[card.key] = err
  }

  return errors
}

export const hasErrors = (errors: DeckFormErrors) =>
  !!(errors.title || errors.description || errors.cards || Object.keys(errors.card).length)

export function toDeckInput(form: {
  title: string
  description: string
  isPublic: boolean
  cards: EditableCard[]
}): DeckInput {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    isPublic: form.isPublic,
    cards: form.cards
      .filter((c) => !isBlank(c))
      .map((c) => ({ question: c.question.trim(), answer: c.answer.trim() })),
  }
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items
  const copy = [...items]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved!)
  return copy
}
