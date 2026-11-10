// Captures README screenshots from a running stack (default http://localhost:3000)
// using the seed demo account. Usage: node scripts/screenshots.mjs
import { chromium } from '@playwright/test'

const base = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
const out = new URL('../../docs/screenshots/', import.meta.url)
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const shot = (name) =>
  page.screenshot({ path: new URL(`${name}.png`, out).pathname.replace(/^\/([A-Z]:)/, '$1') })

await page.goto(`${base}/`)
await shot('landing')

await page.goto(`${base}/auth/login`)
await page.getByRole('textbox', { name: 'E-mail' }).fill('demo@quizdeck.dev')
await page.getByRole('textbox', { name: 'Password', exact: true }).fill('Demo-password-1')
await page.getByRole('button', { name: 'Log in' }).click()
await page.waitForURL(/library/)
await page.waitForTimeout(5000) // let the welcome toast fade
await shot('library')

await page.getByRole('link', { name: 'European capitals' }).click()
await page.waitForURL(/decks\//)
const deckUrl = page.url()
await shot('deck')

await page.goto(`${deckUrl}/study`)
await page.getByRole('button', { name: 'Show definition' }).click()
await page.waitForTimeout(600)
await shot('study')

await page.goto(`${deckUrl}/test`)
await page.getByRole('radio').first().waitFor()
await page.getByRole('radio').nth(1).click()
await shot('test')

await page.goto(`${deckUrl}/edit`)
await shot('editor')

const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
})
await mobile.goto(`${base}/explore`)
await mobile.screenshot({
  path: new URL('mobile-explore.png', out).pathname.replace(/^\/([A-Z]:)/, '$1'),
})

await browser.close()
process.stdout.write(`Screenshots written to ${out.pathname}\n`)
