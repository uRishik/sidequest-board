import { expect, test } from './board'

test('a card dragged to another column stays there', async ({ board }) => {
  await board.dealSample()
  await board.drag(board.card('Let players remap'), board.card('Pause menu'))
  await expect(board.column('In Review')).toContainText('Let players remap controls')
  const order = await board.titles('In Review').allInnerTexts()
  await board.reload()
  await expect(board.titles('In Review')).toHaveText(order)
})

test('a dropped card comes down exactly on its slot', async ({ board, page }) => {
  await board.dealSample()
  const id = await board.card('Let players remap').getAttribute('data-card')
  await page.evaluate((card) => {
    const seen: { gap: number; column?: string }[] = []
    Object.assign(window, { seen })
    window.addEventListener(
      'mouseup',
      function look() {
        const held = document.querySelector('.tile-held')?.getBoundingClientRect()
        const slot = document.querySelector<HTMLElement>(`li [data-card="${card}"]`)!
        const { x, y } = slot.getBoundingClientRect()
        if (held)
          seen.push({
            gap: Math.hypot(held.x - x, held.y - y),
            column: slot.closest<HTMLElement>('[data-column]')?.dataset.column,
          })
        if (held || seen.length === 0) requestAnimationFrame(look)
      },
      { once: true },
    )
  }, id)
  await board.drag(board.card('Let players remap'), board.card('Pause menu'))
  await expect(page.locator('.tile-held')).toHaveCount(0)
  const seen = await page.evaluate(() => (window as unknown as { seen: { gap: number; column: string }[] }).seen)
  expect(seen.at(-1)!.gap).toBeLessThan(2.5)
  expect(new Set(seen.map((frame) => frame.column))).toEqual(new Set(['in_review'])) // never flashes back
})

test('an empty column takes a card dropped anywhere below it', async ({ board, page }) => {
  await board.startEmpty()
  await page.keyboard.type('Only one')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  const target = (await board.column('Done').boundingBox())!
  await board.card('Only one').hover()
  await page.mouse.down()
  await page.mouse.move(target.x + 100, target.y + target.height - 40, { steps: 15 })
  await page.mouse.up()
  await expect(board.column('Done')).toContainText('Only one')
})

test('the column under a held card lights up', async ({ board, page }) => {
  await board.dealSample()
  const target = (await board.column('Done').boundingBox())!
  await board.card('Let players remap').hover()
  await page.mouse.down()
  await page.mouse.move(target.x + 100, target.y + 200, { steps: 10 })
  await expect(page.locator('[data-target=true] h2')).toHaveText('Done')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(board.column('To Do')).toContainText('Let players remap')
})

test('cards can be moved and reordered from the keyboard', async ({ board, page }) => {
  await board.dealSample()
  await board.card('Write store page').focus()
  await page.keyboard.press('Shift+ArrowUp')
  await expect(board.titles('To Do').nth(2)).toHaveText('Write store page copy')
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft']) await page.keyboard.press(`Shift+${key}`)
  await expect(board.card('Write store page')).toBeFocused()
  await board.reload()
  await expect(board.column('In Progress')).toContainText('Write store page copy')
})

test('one move is one save and one read', async ({ board, page }) => {
  await board.dealSample()
  await board.settle()
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/rest/v1/') && r.method() !== 'OPTIONS')
      requests.push(`${r.method()} ${new URL(r.url()).pathname}`)
  })
  await board.card('Boss fight').focus()
  await page.keyboard.press('Shift+ArrowRight')
  await page.waitForTimeout(1500)
  expect(requests).toEqual(['POST /rest/v1/rpc/move_tasks', 'GET /rest/v1/tasks'])
})

test('two tabs of the same guest stay in step', async ({ board, context }) => {
  await board.dealSample()
  await board.settle()
  const second = await context.newPage()
  await second.goto('/board')
  await expect(second.locator('[data-card]')).toHaveCount(11)
  await second.waitForTimeout(500) // time to join the live channel
  await board.card('Boss fight').focus()
  await board.page.keyboard.press('Shift+ArrowRight')
  await expect(second.getByRole('region', { name: 'In Review' })).toContainText('Boss fight music')
})

test('whoever stands under a column reacts to the task that is held over it', async ({ board, page }) => {
  await board.dealSample()
  const mood = (column: 'To Do' | 'Done') => board.column(column).locator('.face')
  await expect(mood('To Do')).toHaveAttribute('data-mood', 'asleep')
  const [from, to] = [(await board.card('Boss fight').boundingBox())!, (await board.card('Pick a name').boundingBox())!]
  await page.mouse.move(from.x + 60, from.y + 20)
  await page.mouse.down()
  await page.mouse.move(to.x + 60, to.y + 24, { steps: 15 })
  await expect(mood('To Do')).toHaveAttribute('data-mood', 'awake')
  await expect(mood('Done')).toHaveAttribute('data-mood', 'surprised')
  await page.mouse.up()
  await expect(mood('Done')).toHaveAttribute('data-mood', 'starry')
  await expect(mood('Done')).toHaveAttribute('data-mood', 'pleased')
  await expect(mood('To Do')).toHaveAttribute('data-mood', 'asleep')
})

test('finishing a task throws confetti, reopening it does not', async ({ board, page }) => {
  await board.dealSample()
  const thrown = await page.evaluateHandle(() => {
    const seen = { count: 0 }
    new MutationObserver((changes) => {
      for (const { addedNodes } of changes)
        for (const node of addedNodes) if ((node as Element).classList?.contains('confetti')) seen.count++
    }).observe(document.body, { childList: true })
    return seen
  })
  await board.drag(board.card('Boss fight'), board.card('Pick a name'))
  await expect.poll(() => thrown.evaluate((seen) => seen.count)).toBe(1)
  await expect(page.locator('.confetti')).toHaveCount(0)
  await board.drag(board.card('Boss fight'), board.card('Let players remap'))
  await expect(board.titles('To Do').filter({ hasText: 'Boss fight' })).toHaveCount(1)
  await page.waitForTimeout(500)
  expect(await thrown.evaluate((seen) => seen.count)).toBe(1)
})
