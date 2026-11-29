import { expect, test, type Page } from '@playwright/test'

const IGNORED = [/GPU stall due to ReadPixels/i, /Automatic fallback to software WebGL/i, /WebGL.*performance/i]

function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' && !IGNORED.some((r) => r.test(m.text()))) errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  return errors
}

async function ready(page: Page) {
  await page.goto('/')
  await expect(page.locator('#hero-title')).toBeVisible()
  // intro hands over within ~2s; wait for the primary CTA to be revealed
  await expect(page.getByRole('button', { name: /Explore My Work/ })).toBeVisible({ timeout: 15_000 })
}

test.describe('Homepage', () => {
  test('renders hero, globe and no console errors', async ({ page }) => {
    const errors = collectErrors(page)
    await ready(page)
    await expect(page.locator('#hero-title')).toContainText('Data Engineer')
    await expect(page.locator('#hero-title .accent')).toHaveText('Analytics Builder')
    await expect(page.locator('.globe-canvas canvas')).toBeVisible()
    // Bangalore tooltip becomes visible once the globe has assembled
    await expect(page.locator('.globe-tip--base')).toContainText('Bangalore')
    await expect
      .poll(async () => Number(await page.locator('.globe-tip--base').evaluate((e) => e.style.opacity || 0)), { timeout: 15_000 })
      .toBeGreaterThan(0.3)
    await page.waitForTimeout(1000)
    expect(errors, errors.join('\n')).toEqual([])
  })

  test('intro is skippable and not replayed in the same session', async ({ page }) => {
    await page.goto('/')
    const skip = page.getByRole('button', { name: /Skip intro/ })
    if (await skip.isVisible().catch(() => false)) await skip.click()
    await expect(page.getByRole('button', { name: /Explore My Work/ })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: /Skip intro/ })).toHaveCount(0)
  })

  test('globe drag rotates the view', async ({ page }) => {
    await ready(page)
    const tip = page.locator('.globe-tip--base')
    await expect
      .poll(async () => Number(await tip.evaluate((e) => e.style.opacity || 0)), { timeout: 15_000 })
      .toBeGreaterThan(0.3)
    const box = (await page.locator('.globe-canvas canvas').boundingBox())!
    const before = await tip.evaluate((e) => e.style.transform)
    // the globe sits in the right half on desktop
    const x = box.x + box.width * 0.69
    const y = box.y + box.height * 0.42
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 160, y, { steps: 12 })
    await page.mouse.up()
    await page.waitForTimeout(300)
    const after = await tip.evaluate((e) => e.style.transform)
    expect(after).not.toEqual(before)
  })
})

test.describe('Navigation & buttons', () => {
  test('Explore My Work scrolls to Selected Work', async ({ page }) => {
    await ready(page)
    await page.getByRole('button', { name: /Explore My Work/ }).click()
    await expect
      .poll(async () => page.locator('#work').evaluate((e) => Math.abs(e.getBoundingClientRect().top)), { timeout: 5000 })
      .toBeLessThan(80)
  })

  test('See the Pipeline scrolls and starts the guided tour', async ({ page }) => {
    await ready(page)
    await page.getByRole('button', { name: /See the Pipeline/ }).click()
    await expect
      .poll(async () => page.locator('#pipeline').evaluate((e) => Math.abs(e.getBoundingClientRect().top)), { timeout: 5000 })
      .toBeLessThan(80)
    await expect(page.getByRole('button', { name: /Pause tour/ })).toBeVisible()
    await expect(page.getByRole('tab', { name: /Transform/ })).toHaveAttribute('aria-selected', 'true', { timeout: 6000 })
  })

  test('primary nav links move between chapters', async ({ page }) => {
    await ready(page)
    for (const name of ['Pipeline', 'Work', 'Expertise', 'About']) {
      await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name, exact: true }).click()
      await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name, exact: true })).toHaveAttribute(
        'aria-current',
        'true',
        {
          timeout: 5000,
        },
      )
    }
    await page.getByRole('button', { name: /Let.s Connect/ }).click()
    await expect
      .poll(async () => page.locator('#contact').evaluate((e) => e.getBoundingClientRect().top), { timeout: 5000 })
      .toBeLessThan(200)
  })
})

test.describe('Pipeline', () => {
  test('selecting stages updates the panel; keyboard works', async ({ page }) => {
    await ready(page)
    await page.locator('#pipeline').scrollIntoViewIfNeeded()
    await page.getByRole('tab', { name: /Validate/ }).click()
    await expect(page.getByRole('tabpanel')).toContainText('Every row is checked against the grain')
    await page.getByRole('tab', { name: /Validate/ }).press('ArrowRight')
    await expect(page.getByRole('tab', { name: /Report/ })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('tabpanel').locator('h3')).toHaveText('Report')
    await page.getByRole('button', { name: /Next/ }).click()
    await expect(page.getByRole('tabpanel').locator('h3')).toHaveText('Ingest')
  })

  test('hero stage tiles open the matching stage', async ({ page }) => {
    await ready(page)
    await page.locator('.stage-tile--validate').click()
    await expect(page.getByRole('tab', { name: /Validate/ })).toHaveAttribute('aria-selected', 'true')
  })
})

test.describe('Case studies', () => {
  test('open, navigate to next, close with Escape', async ({ page }) => {
    await ready(page)
    await page.locator('#work').scrollIntoViewIfNeeded()
    await page
      .getByRole('link', { name: /Product Sales & Revenue/ })
      .first()
      .click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('#cs-title')).toHaveText('Product Sales & Revenue')
    await expect(page).toHaveURL(/#\/work\/product-sales-revenue/)
    await dialog.getByRole('link', { name: /Next case study/ }).click()
    await expect(dialog.locator('#cs-title')).toHaveText('Campaign Performance')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('concept project is clearly labelled', async ({ page }) => {
    await page.goto('/#/work/fraud-analytics-data-platform')
    await expect(page.getByRole('dialog')).toContainText('Concept · design exploration')
  })

  test('deep link opens a case study directly', async ({ page }) => {
    await page.goto('/#/work/campaign-performance')
    await expect(page.getByRole('dialog').locator('#cs-title')).toHaveText('Campaign Performance')
  })
})

test.describe('Content integrity', () => {
  test('no placeholders, unverified skills or empty links in production', async ({ page }) => {
    await ready(page)
    await expect(page.locator('.dev-placeholder')).toHaveCount(0)
    await expect(page.locator('.skills__list li.is-unverified')).toHaveCount(0)
    await expect(page.getByText(/will appear here shortly/i)).toHaveCount(0)
    await expect(page.locator('.skills__list li').first()).toBeVisible()
    await expect(page.locator('a[href^="mailto:contact@kurianabraham.site"]').first()).toBeAttached()
    const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href')))
    expect(hrefs.filter((h) => !h || h === '#' || h.includes('undefined') || h.includes('null'))).toEqual([])
  })

  test('Bangalore clock shows a valid HH:MM:SS time', async ({ page }) => {
    await ready(page)
    await expect(page.locator('.contact__time')).toHaveText(/^\d{2}:\d{2}:\d{2}$/)
  })
})

test.describe('Reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('skips intro and shows content immediately', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: /Skip intro/ })).toHaveCount(0)
    await expect(page.locator('#hero-title')).toBeVisible()
    await expect(page.getByRole('button', { name: /Explore My Work/ })).toBeVisible({ timeout: 3000 })
  })
})

test.describe('Mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  test('menu opens and navigates', async ({ page }) => {
    await ready(page)
    await page.getByRole('button', { name: 'Open menu' }).click()
    const menu = page.locator('#mobile-menu')
    await expect(menu).toBeVisible()
    await menu.getByRole('link', { name: /Selected Work/ }).click()
    await expect(menu).toHaveCount(0)
    await expect
      .poll(async () => page.locator('#work').evaluate((e) => Math.abs(e.getBoundingClientRect().top)), { timeout: 5000 })
      .toBeLessThan(80)
  })
})
