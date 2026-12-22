import { expect, test } from './board'

test('the pawn walks as far as the die says', async ({ board, page }) => {
  await page.goto('/')
  const pawn = page.locator('svg [data-tone="blue"].pawn-in')
  await expect(pawn).toBeVisible()
  await page.waitForTimeout(2600) // the first three spaces are walked without asking
  const before = (await pawn.boundingBox())!.x
  await board.button('Roll the die').click()
  await expect(page.locator('main output').first()).toHaveText(/^(One|Two|Three|Four|Five|Six) spaces?\.$/)
  expect((await pawn.boundingBox())!.x).toBeGreaterThan(before + 20)
})

test('a task moves through all four columns as the page scrolls', async ({ page }) => {
  await page.goto('/')
  const lit = page.locator('.story-tray[data-target="true"]')
  for (const [step, column] of [['Write it down', 'To Do'], ['Pick it up', 'In Progress'], ['Pass it round', 'In Review'], ['Put it down', 'Done']] as const) {
    await page.getByRole('heading', { name: step }).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(lit).toHaveText(new RegExp(`^\\s*${column}`))
  }
})

test('the board can also be dealt from the end of the page', async ({ board, page }) => {
  await page.goto('/')
  await board.button('Deal me in').click()
  await expect(page.locator('[data-card]')).toHaveCount(11)
  await expect(page.locator('.lid')).toHaveCount(0)
  await expect(board.card('Let players remap')).toBeInViewport({ ratio: 1 })
})

test('the logo leads to the home page, and back to the same board', async ({ board, page }) => {
  await board.dealSample()
  for (const back of [() => board.button('Back to your board').click(), () => page.goBack()]) {
    await board.button('Sidequest').click()
    await expect(page.getByRole('heading', { name: 'Your move' })).toBeVisible()
    await expect(board.button('Deal a sample board')).toHaveCount(0)
    await back()
    await expect(page.locator('[data-card]')).toHaveCount(11)
  }
})

test('nothing on the home page is cut off at any width', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Your move' })).toBeVisible()
  for (const width of [320, 390, 600, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 860 })
    await page.waitForTimeout(100)
    const cut = await page.evaluate(() => [
      ...(document.documentElement.scrollWidth > innerWidth ? ['the page'] : []),
      // The board in the story slides past on purpose.
      ...[...document.querySelectorAll('.home :is(h1, h2, h3, p, a, button, kbd, output, .flat-die, .window)')]
        .filter((e) => !e.closest('.story-board') && e.getBoundingClientRect().width > 0)
        .filter((e) => e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)
        .map((e) => e.textContent || e.className),
    ])
    expect(cut, `at ${width} pixels`).toEqual([])
  }
})

test('with reduced motion nothing flies, and everything still works', async ({ board, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await board.button('Roll the die').click()
  await expect(page.locator('main output').first()).toHaveText(/spaces?\.$/)
  await board.button('Deal a sample board').click()
  await expect(page.locator('[data-card]')).toHaveCount(11)
  expect(await page.locator('.lid, .confetti, [data-dealing]').count()).toBe(0)
})
