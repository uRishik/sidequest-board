import { expect, test } from './board'

test('a refused move goes back and says so', async ({ board, page }) => {
  await board.dealSample()
  await board.settle()
  await board.breakSaves('refused')
  await board.card('Record footsteps').focus()
  await page.keyboard.press('Shift+ArrowRight')
  await expect(board.column('In Progress')).toContainText('Record footsteps')
  await expect(page.getByText('Card moved back')).toBeVisible()
  await expect(board.column('To Do')).toContainText('Record footsteps')
})

test('a move lost to a bad connection can be tried again', async ({ board, page }) => {
  await board.dealSample()
  await board.settle()
  await board.breakSaves('cut off')
  await board.card('Record footsteps').focus()
  await page.keyboard.press('Shift+ArrowRight')
  await expect(board.button('Try again')).toBeVisible({ timeout: 15_000 })
  await board.repair()
  await board.button('Try again').click()
  await board.reload()
  await expect(board.column('In Progress')).toContainText('Record footsteps')
})

test('changes made offline are sent on return', async ({ board, page, context }) => {
  await board.dealSample()
  await board.settle()
  await context.setOffline(true)
  await expect(page.getByText('You are offline')).toBeVisible()
  await board.card('Boss fight').focus()
  await page.keyboard.press('Shift+ArrowRight')
  await context.setOffline(false)
  await expect(page.getByText('You are offline')).toBeHidden()
  await board.reload()
  await expect(board.column('In Review')).toContainText('Boss fight')
})

test('closing the tab warns only while something would be lost', async ({ board, page, context }) => {
  await board.dealSample()
  await board.settle()
  let warnings = 0
  page.on('dialog', (dialog) => {
    warnings += 1
    void dialog.accept()
  })
  await page.reload()
  await expect(page.locator('[data-card]')).toHaveCount(11)
  expect(warnings).toBe(0)

  await context.setOffline(true)
  await board.card('Boss fight').click()
  await page.keyboard.press('Escape')
  await board.card('Boss fight').focus()
  await page.keyboard.press('Shift+ArrowRight')
  await context.setOffline(false)
  await page.route('**/rest/v1/**', () => {}) // saves that never finish
  await page.keyboard.press('Shift+ArrowLeft')
  await page.reload()
  expect(warnings).toBe(1)
})

test('a server that never answers is reported, not waited for', async ({ board, page }) => {
  await board.dealSample()
  await board.settle()
  await page.route('**/rest/v1/tasks*', () => {})
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Your tasks could not be loaded', { timeout: 25_000 })
  await board.repair()
  await board.button('Try again').click()
  await expect(page.locator('[data-card]')).toHaveCount(11)
})

test('a sign-in problem explains itself and recovers', async ({ board, page }) => {
  await page.route('**/auth/v1/signup*', (route) =>
    route.fulfill({
      status: 422,
      headers: { 'access-control-allow-origin': '*' },
      json: {
        code: 'anonymous_provider_disabled',
        error_code: 'anonymous_provider_disabled',
        msg: 'Anonymous sign-ins are disabled',
      },
    }),
  )
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Your board could not be opened')
  await board.repair()
  await board.button('Try again').click()
  await expect(board.button('Deal a sample board')).toBeEnabled()
})

test('another guest starts with nothing of mine', async ({ board, browser, baseURL }) => {
  await board.dealSample()
  const stranger = await (await browser.newContext({ baseURL })).newPage()
  await stranger.goto('/')
  await expect(stranger.getByRole('button', { name: 'Deal a sample board' })).toBeEnabled()
  await expect(stranger.locator('[data-card]')).toHaveCount(0)
})

test('if part of the app does not arrive, it says so and trying again works', async ({ board, page }) => {
  await page.route(/supabase-js/, (route) => route.abort())
  await page.goto('/')
  await expect(page.getByText('Your board could not be opened')).toBeVisible()
  await expect(page.getByText('Check your internet connection')).toBeVisible()
  await page.unroute(/supabase-js/)
  await board.button('Try again').click()
  await expect(board.button('Deal a sample board')).toBeEnabled()
})
