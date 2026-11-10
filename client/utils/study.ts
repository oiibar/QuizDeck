import type { Card } from '~/types/api'

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

export type Mark = 'known' | 'learning'

/**
 * Flashcard study session: walk through cards, flip, and self-grade.
 * Pure state machine so it can be unit tested without the DOM.
 */
export class StudySession {
  index = 0
  flipped = false
  readonly marks = new Map<number, Mark>()

  constructor(readonly cards: readonly Card[]) {}

  get current(): Card | undefined {
    return this.cards[this.index]
  }

  get finished(): boolean {
    return this.cards.length > 0 && this.marks.size === this.cards.length
  }

  get knownCount() {
    return [...this.marks.values()].filter((m) => m === 'known').length
  }

  get learningIndexes(): number[] {
    return [...this.marks.entries()].filter(([, m]) => m === 'learning').map(([i]) => i)
  }

  flip() {
    this.flipped = !this.flipped
  }

  go(index: number) {
    if (index < 0 || index >= this.cards.length) return
    this.index = index
    this.flipped = false
  }

  next() {
    this.go(this.index + 1)
  }

  prev() {
    this.go(this.index - 1)
  }

  mark(mark: Mark) {
    this.marks.set(this.index, mark)
    const nextUnmarked = this.cards.findIndex((_, i) => i > this.index && !this.marks.has(i))
    if (nextUnmarked !== -1) this.go(nextUnmarked)
    else {
      const anyUnmarked = this.cards.findIndex((_, i) => !this.marks.has(i))
      if (anyUnmarked !== -1) this.go(anyUnmarked)
    }
  }
}
