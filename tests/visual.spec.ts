import { expect, test } from '@playwright/test'

/**
 * Captures screenshots at every target breakpoint and asserts there is no
 * horizontal overflow. Output: screenshots/<width>-<section>.png
 */
const VIEWPORTS = [
  { w: 1920, h: 1080 },
  { w: 1440, h: 900 },
  { w: 1280, h: 800 },
  { w: 1024, h: 768 },
  { w: 768, h: 1024 },
  { w: 390, h: 844 },
  { w: 360, h: 780 },
]
const SECTIONS = ['pipeline', 'work', 'expertise', 'about', 'contact']

for (const vp of VIEWPORTS) {
  test(`layout @ ${vp.w}px`, async ({ browser }) => {
    const mobile = vp.w < 768
    const ctx = await browser.newContext({
      viewport: { width: vp.w, height: vp.h },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: 1,
    })
    const page = await ctx.newPage()
    // pin quality so software-rendered (SwiftShader) runs still show the full globe
    await page.goto(mobile ? '/?quality=medium' : '/?quality=high')
    await expect(page.getByRole('button', { name: /Explore My Work/ })).toBeVisible({ timeout: 15_000 })
    // let the globe assemble and the Bangalore tooltip settle
    await page.waitForTimeout(2500)

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, 'horizontal overflow (px)').toBeLessThanOrEqual(0)

    await page.screenshot({ path: `screenshots/${vp.w}-hero.png` })

    if (vp.w === 1440 || vp.w === 390) {
      for (const id of SECTIONS) {
        await page.evaluate((s) => document.getElementById(s)!.scrollIntoView(), id)
        await page.waitForTimeout(1300)
        await page.screenshot({ path: `screenshots/${vp.w}-${id}.png` })
      }
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.goto('/?quality=low#/work/product-sales-revenue')
      await page.waitForTimeout(1500)
      await page.screenshot({ path: `screenshots/${vp.w}-case-study.png` })
    }
    await ctx.close()
  })
}
