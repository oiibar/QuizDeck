import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.describe('public pages', () => {
  test('landing page renders and links to signup', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/QuizDeck/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Flashcards that')
    await page.getByRole('link', { name: 'Get started' }).click()
    await expect(page).toHaveURL(/\/auth\/signup/)
  })

  test('explore lists public decks without logging in', async ({ page }) => {
    await page.goto('/explore')
    await expect(page.getByRole('heading', { name: 'Explore' })).toBeVisible()
    await expect(page.locator('article').first()).toBeVisible()
  })

  test('protected pages redirect to login and back', async ({ page }) => {
    await page.goto('/library')
    await expect(page).toHaveURL(/\/auth\/login\?redirect=(%2F|\/)library/)
  })

  test('unknown deck shows the 404 page', async ({ page }) => {
    const res = await page.goto('/decks/00000000-0000-4000-8000-000000000000')
    expect(res?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  })

  test('landing and login have no serious accessibility violations', async ({ page }) => {
    for (const path of ['/', '/auth/login']) {
      await page.goto(path)
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      const serious = results.violations.filter((v) =>
        ['serious', 'critical'].includes(v.impact ?? ''),
      )
      expect(serious, JSON.stringify(serious.map((v) => v.id))).toEqual([])
    }
  })
})
