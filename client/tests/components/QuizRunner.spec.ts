import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import QuizRunner from '../../components/study/QuizRunner.vue'
import type { QuizQuestion } from '../../types/api'
import type { QuizResult } from '../../utils/quiz'

const questions: QuizQuestion[] = [
  { cardIndex: 0, question: 'France', options: ['Rome', 'Paris'], correctOption: 1 },
  { cardIndex: 1, question: 'Italy', options: ['Rome', 'Paris'], correctOption: 0 },
]

describe('QuizRunner', () => {
  it('records answers via radio buttons and emits a scored result', async () => {
    const wrapper = await mountSuspended(QuizRunner, { props: { questions } })

    const radios = () => wrapper.findAll('[role="radio"]')
    await radios()[1]!.trigger('click')
    expect(radios()[1]!.attributes('aria-checked')).toBe('true')

    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Next'))!
      .trigger('click')
    expect(wrapper.text()).toContain('Italy')

    await radios()[1]!.trigger('click') // wrong on purpose
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Submit'))!
      .trigger('click')

    const [[result]] = wrapper.emitted('finish') as [[QuizResult]]
    expect(result).toMatchObject({ total: 2, correct: 1, percent: 50 })
  })

  it('supports number keys inside the radio group', async () => {
    const wrapper = await mountSuspended(QuizRunner, { props: { questions } })
    await wrapper.find('[role="radiogroup"]').trigger('keydown', { key: '2' })
    expect(wrapper.findAll('[role="radio"]')[1]!.attributes('aria-checked')).toBe('true')
  })
})
