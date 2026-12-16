import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
test('review WCAG A and AA rules across the main screens', async ({ page }) => {
  test.setTimeout(90000)
  const problems: string[] = []
  const check = async (name: string) => {
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    for (const v of result.violations) {
      console.log(
        name,
        v.id,
        v.nodes.map((node) => node.target),
      )
      problems.push(
        [
          name,
          v.id,
          v.nodes.length,
          v.nodes[0].target.join(' '),
          (v.nodes[0].failureSummary || '').slice(-235),
        ].join(' | '),
      )
    }
  }
  const click = async (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('/')
  await page.locator('.peaks i').first().waitFor()
  await check('Intro')
  await click('Explore sample')
  await page.locator('.mainmedia').first().waitFor()
  await check('Image')
  await click('Music')
  await page.getByRole('button', { name: 'Play music' }).waitFor()
  await check('Music')
  await click('Advanced controls')
  await check('Inspector')
  await page.keyboard.press('Escape')
  for (const n of ['Library', 'Models', 'Labs', 'Settings']) {
    await click(n)
    await check(n)
  }
  expect(problems).toEqual([])
})
