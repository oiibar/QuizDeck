import { describe, expect, it } from 'vitest'
import { StudySession, shuffle } from '../../utils/study'

const cards = [
  { question: 'q1', answer: 'a1' },
  { question: 'q2', answer: 'a2' },
  { question: 'q3', answer: 'a3' },
]

describe('StudySession', () => {
  it('flips and resets the flip when moving', () => {
    const s = new StudySession(cards)
    s.flip()
    expect(s.flipped).toBe(true)
    s.next()
    expect(s.index).toBe(1)
    expect(s.flipped).toBe(false)
  })

  it('clamps navigation at the edges', () => {
    const s = new StudySession(cards)
    s.prev()
    expect(s.index).toBe(0)
    s.go(10)
    expect(s.index).toBe(0)
  })

  it('advances to the next unmarked card and finishes when all are marked', () => {
    const s = new StudySession(cards)
    s.mark('known')
    expect(s.index).toBe(1)
    s.mark('learning')
    expect(s.index).toBe(2)
    expect(s.finished).toBe(false)
    s.mark('known')
    expect(s.finished).toBe(true)
    expect(s.knownCount).toBe(2)
    expect(s.learningIndexes).toEqual([1])
  })

  it('wraps around to earlier unmarked cards', () => {
    const s = new StudySession(cards)
    s.go(2)
    s.mark('known')
    expect(s.index).toBe(0)
  })
})

describe('shuffle', () => {
  it('keeps every item and does not mutate the input', () => {
    const input = [1, 2, 3, 4, 5, 6]
    const out = shuffle(input)
    expect(input).toEqual([1, 2, 3, 4, 5, 6])
    expect([...out].sort()).toEqual(input)
  })
})
