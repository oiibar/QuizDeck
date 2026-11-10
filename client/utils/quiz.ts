import type { QuizQuestion } from '~/types/api'

export interface QuizAnswer {
  questionIndex: number
  selectedOption: number
}

export interface QuizResultItem {
  question: QuizQuestion
  selectedOption: number | null
  correct: boolean
}

export interface QuizResult {
  total: number
  correct: number
  answered: number
  percent: number
  items: QuizResultItem[]
}

/** Pure scoring logic for the test mode. Unanswered questions count as wrong. */
export function scoreQuiz(questions: QuizQuestion[], answers: Map<number, number>): QuizResult {
  const items = questions.map((question, index): QuizResultItem => {
    const selected = answers.has(index) ? answers.get(index)! : null
    return { question, selectedOption: selected, correct: selected === question.correctOption }
  })
  const correct = items.filter((i) => i.correct).length
  const total = questions.length
  return {
    total,
    correct,
    answered: answers.size,
    percent: total === 0 ? 0 : Math.round((correct / total) * 100),
    items,
  }
}

export function resultHeadline(percent: number): string {
  if (percent === 100) return 'Perfect score!'
  if (percent >= 80) return 'Great job!'
  if (percent >= 50) return 'Good progress, keep going.'
  return 'Keep practising, you will get there.'
}
