import { test, expect, type Locator } from '@playwright/test'

const bloom = (layer: Locator) =>
  layer.evaluate((el) => {
    const matrix = new DOMMatrix(getComputedStyle(el).transform)
    return Math.hypot(matrix.a, matrix.b)
  })

test('Home animates the listening glow without requesting audio and respects motion preferences', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      document.documentElement.dataset.requestedMedia = 'true'
      throw new Error('Unexpected capture request')
    }
  })
  await page.goto('/')
  const orb = page.locator('.welcome .brand-orb [data-slot="glow-orb"]')
  const layer = orb.locator(':scope > div:first-child > div:nth-child(2)')
  await expect(orb).toHaveAttribute('data-state', 'listening')
  await expect(orb).toHaveAttribute('aria-hidden', 'true')
  await expect(orb.locator(':scope > div:nth-child(2)')).toHaveCSS(
    'background-image',
    /255, 255, 255/,
  )
  // Test the changing size as well as rotation. A fixed level of zero still spins.
  await expect.poll(() => bloom(layer)).toBeGreaterThan(1)
  await expect.poll(() => bloom(layer)).toBeLessThan(0.97)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(orb).toHaveAttribute('data-paused', 'true')
  // React commits data-paused before the effect writes its static listening frame.
  // Wait for that frame (0.82 + 0.3 × 0.5) before checking that it remains still.
  await expect.poll(() => bloom(layer)).toBeCloseTo(0.97, 4)
  const frozen = await layer.evaluate((el) => getComputedStyle(el).transform)
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
  await expect(layer).toHaveCSS('transform', frozen)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(() => bloom(layer)).toBeGreaterThan(1)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('switch', { name: 'Reduce motion' }).click()
  await page.keyboard.press('Escape')
  await expect(orb).toHaveAttribute('data-paused', 'true')
  await expect(page.locator('html')).not.toHaveAttribute('data-requested-media', 'true')
  await page.reload()
  await expect(orb).toHaveAttribute('data-paused', 'true')
  await expect(page.locator('html')).not.toHaveAttribute('data-requested-media', 'true')
})

test('The listening glow and entry actions fit a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const orb = page.locator('.welcome .brand-orb [data-state="listening"]')
  await expect(orb).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Open Studio' })).toBeInViewport({ ratio: 1 })
  await page.evaluate(() => document.fonts.ready)
  await expect
    .poll(() => bloom(orb.locator(':scope > div:first-child > div:first-child')))
    .toBeGreaterThan(1)
  await page.screenshot({ path: 'test-results/Mobile.png', animations: 'disabled' })
})
