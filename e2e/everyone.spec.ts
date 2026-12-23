import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './board'

/** WCAG 2.2 AA, plus the rule that spoken names contain the visible text. */
const WCAG = {
  runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
  rules: { 'label-content-name-mismatch': { enabled: true } },
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`no accessibility problems in the ${colorScheme} theme`, () => {
    test.use({ colorScheme })

    const check = async (page: Page, screen: string) => {
      await page.waitForTimeout(400) // colours are only final once animations end
      const { violations } = await new AxeBuilder({ page }).options(WCAG).analyze()
      expect(
        violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`),
        screen,
      ).toEqual([])
    }

    test('on the home page, whatever the die says', async ({ board, page }) => {
      await page.addInitScript(() => {
        Math.random = () => 0
      }) // each roll is one more than the last
      await page.goto('/')
      await expect(board.button('Deal a sample board')).toBeEnabled()
      await page.waitForTimeout(1500) // the opening scene
      await check(page, 'two')
      for (const says of ['Three', 'Four', 'Five', 'Six', 'One']) {
        await board.button('Roll the die').click()
        await expect(page.locator('.opening output')).toContainText(says)
        await page.waitForTimeout(500)
        await check(page, says)
      }
    })

    test('on the board', async ({ board, page }) => {
      await board.dealSample()
      await check(page, 'board')
      await board.card('Save file').click()
      await expect(page.getByText('Reproduced it')).toBeVisible()
      await check(page, 'panel')
      await page.keyboard.press('Escape')
      await page.keyboard.press('n')
      await check(page, 'new task')
      await page.keyboard.press('Escape')
      await board.button('Manage team').click()
      await check(page, 'team')
      await page.keyboard.press('Escape')
      await page.getByPlaceholder('Search tasks').fill('zzz')
      await check(page, 'no matches')
    })
  })
}

test('a phone on its side still shows whole tasks, and hides the filters behind a button', async ({ board, page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await board.dealSample()
  await expect(board.card('Let players remap')).toBeInViewport({ ratio: 1 })
  expect((await board.card('Let players remap').boundingBox())!.y).toBeLessThan(120)
  await expect(page.getByPlaceholder('Search tasks')).toBeHidden()
  await board.button('Search and filter').click()
  await expect(page.getByPlaceholder('Search tasks')).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 860 })
  await expect(board.button('Search and filter')).toBeHidden()
})

test('nothing spills out at any width, whatever people type', async ({ board, page }) => {
  await board.dealSample()
  await page.keyboard.press('n')
  await page.keyboard.type('W'.repeat(200))
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-card]')).toHaveCount(12)
  for (const width of [320, 390, 768, 820, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 860 })
    await page.waitForTimeout(100)
    const spills = await page.evaluate(() => [
      ...(document.documentElement.scrollWidth > innerWidth ? ['the page'] : []),
      ...[...document.querySelectorAll('[data-card]')]
        .filter((card) => {
          const edge = card.getBoundingClientRect().right + 1
          return [...card.querySelectorAll('*:not(.sr-only)')].some((part) => part.getBoundingClientRect().right > edge)
        })
        .map((card) => card.textContent),
    ])
    expect(spills, `at ${width} pixels`).toEqual([])
  }
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })

  test('the first task is near the top and every column is one tap away', async ({ board, page }) => {
    await board.dealSample()
    expect((await board.card('Let players remap').boundingBox())!.y).toBeLessThan(200)
    await page.getByRole('navigation', { name: 'Columns' }).getByRole('button', { name: 'Done' }).tap()
    await expect(board.card('Pick a name')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })

  test('the die on the home page can be tapped', async ({ board, page }) => {
    await page.goto('/')
    await board.button('Roll the die').tap()
    const result = page.locator('.opening output')
    await expect(result).not.toBeEmpty()
    const button = (await board.button('Start with an empty one').boundingBox())!
    expect((await result.boundingBox())!.y, 'clear of the text above').toBeGreaterThanOrEqual(button.y + button.height)
  })

  test('search opens from the header', async ({ board, page }) => {
    await board.dealSample()
    await expect(page.getByPlaceholder('Search tasks')).toBeHidden()
    await board.button('Search and filter').tap()
    await page.getByPlaceholder('Search tasks').fill('double jump')
    await expect(page.locator('[data-card]')).toHaveCount(1)
  })
})
