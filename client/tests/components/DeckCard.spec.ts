import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import DeckCard from '../../components/decks/DeckCard.vue'
import type { DeckSummary } from '../../types/api'

const deck = (overrides: Partial<DeckSummary> = {}): DeckSummary => ({
  id: '11111111-1111-4111-8111-111111111111',
  title: 'European capitals',
  description: 'Capitals of Europe',
  isPublic: true,
  pinned: false,
  cardCount: 1,
  owner: { id: 'u1', username: 'ada' },
  isOwner: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
})

describe('DeckCard', () => {
  it('links to the deck and shows owner and singular card count', async () => {
    const wrapper = await mountSuspended(DeckCard, { props: { deck: deck() } })
    expect(wrapper.find('a').attributes('href')).toBe(`/decks/${deck().id}`)
    expect(wrapper.text()).toContain('1 card')
    expect(wrapper.text()).toContain('ada')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('shows an accessible pin toggle only for the owner', async () => {
    const wrapper = await mountSuspended(DeckCard, {
      props: { deck: deck({ isOwner: true, pinned: true }), pinnable: true },
    })
    const button = wrapper.find('button')
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(button.attributes('aria-label')).toBe('Unpin European capitals')
    await button.trigger('click')
    expect(wrapper.emitted('toggle-pin')).toHaveLength(1)
  })
})
