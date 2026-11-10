import { expect, test } from '@playwright/test'

/**
 * The core journey: sign up -> create a deck -> study -> take a test ->
 * see results -> edit -> delete -> log out. Uses a fresh account per run.
 */
test('new user can create, study, test and delete a deck', async ({ page }) => {
  const id = `${Date.now()}`
  const email = `e2e.${id}@example.com`
  const password = 'E2e-password-1'

  // Sign up
  await page.goto('/auth/signup')
  await page.getByRole('textbox', { name: 'E-mail' }).fill(email)
  await page.getByRole('textbox', { name: 'Username' }).fill(`e2e${id.slice(-8)}`)
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill(password)
  await page.getByRole('textbox', { name: 'Confirm password' }).fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/library/)
  await expect(page.getByText('Your library is empty')).toBeVisible()
  await expect(page.getByText('Please confirm your e-mail address')).toBeVisible()

  // Create a deck (client-side validation first)
  await page.getByRole('link', { name: 'New deck' }).click()
  await page.getByRole('button', { name: 'Create deck' }).click()
  await expect(page.getByText('Title is required')).toBeVisible()

  await page.getByRole('textbox', { name: 'Title' }).fill('Planets')
  const pairs = [
    ['Largest planet', 'Jupiter'],
    ['Closest to the Sun', 'Mercury'],
    ['Red planet', 'Mars'],
  ]
  for (const [i, [term, definition]] of pairs.entries()) {
    await page.getByLabel('Term').nth(i).fill(term!)
    await page.getByLabel('Definition', { exact: true }).nth(i).fill(definition!)
  }
  await page.getByRole('button', { name: 'Create deck' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Planets' })).toBeVisible()
  await expect(page.getByText('3 cards')).toBeVisible()

  // Study: flip and grade every card
  await page.getByRole('link', { name: /Flashcards/ }).click()
  for (let i = 0; i < pairs.length; i++) {
    await page.getByRole('button', { name: 'Show definition' }).click()
    await page.getByRole('button', { name: /Got it/ }).click()
  }
  await expect(page.getByRole('heading', { name: 'Round complete' })).toBeVisible()

  // Test: answer every question correctly
  await page.getByRole('link', { name: 'Take a test' }).click()
  for (let i = 0; i < pairs.length; i++) {
    const term = await page.getByRole('heading', { level: 2 }).first().innerText()
    const answer = pairs.find(([t]) => t === term.trim())![1]!
    await page.getByRole('radio', { name: new RegExp(answer) }).click()
    const next = page.getByRole('button', { name: i === pairs.length - 1 ? 'Submit test' : 'Next' })
    await next.click()
  }
  await expect(page.getByText('100%')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Perfect score!' })).toBeVisible()

  // Edit: make it public
  await page.getByRole('link', { name: 'Planets' }).click()
  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByRole('switch').check({ force: true })
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Public', { exact: true })).toBeVisible()

  // Delete
  await page.getByRole('button', { name: 'Delete deck' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete deck' }).click()
  await expect(page).toHaveURL(/\/library/)
  await expect(page.getByText('Your library is empty')).toBeVisible()

  // Log out
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page.getByRole('link', { name: 'Sign up free' })).toBeVisible()
})

test('a user cannot edit another user’s public deck', async ({ page }) => {
  await page.goto('/explore')
  await page.locator('article a').first().click()
  await expect(page.getByRole('link', { name: 'Edit' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Copy to library' })).toBeVisible()
})
