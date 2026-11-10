import { describe, expect, it } from 'vitest'
import type { QuizQuestion } from '../../types/api'
import { resultHeadline, scoreQuiz } from '../../utils/quiz'

const q = (correctOption: number): QuizQuestion => ({
  cardIndex: 0,
  question: 'Q',
  options: ['a', 'b', 'c', 'd'],
  correctOption,
})

describe('scoreQuiz', () => {
  it('counts correct answers and treats unanswered as wrong', () => {
    const questions = [q(0), q(1), q(2), q(3)]
    const answers = new Map([
      [0, 0],
      [1, 3],
      [3, 3],
    ])
    const result = scoreQuiz(questions, answers)
    expect(result).toMatchObject({ total: 4, correct: 2, answered: 3, percent: 50 })
    expect(result.items.map((i) => i.correct)).toEqual([true, false, false, true])
    expect(result.items[2]!.selectedOption).toBeNull()
  })

  it('handles an empty quiz without dividing by zero', () => {
    expect(scoreQuiz([], new Map()).percent).toBe(0)
  })

  it('rounds percentages', () => {
    const result = scoreQuiz([q(0), q(0), q(0)], new Map([[0, 0]]))
    expect(result.percent).toBe(33)
  })
})

describe('resultHeadline', () => {
  it.each([
    [100, 'Perfect'],
    [85, 'Great'],
    [50, 'Good'],
    [10, 'Keep practising'],
  ])('%i%%', (percent, expected) => {
    expect(resultHeadline(percent)).toContain(expected)
  })
})
