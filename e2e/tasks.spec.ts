import { expect, test } from './board'

test('several tasks can be typed one after another', async ({ board, page }) => {
  await board.startEmpty()
  for (const title of ['One', 'Two', 'Three']) {
    await page.keyboard.type(title)
    await page.keyboard.press('Enter')
  }
  await page.keyboard.type('Not this one')
  await page.keyboard.press('Escape')
  await expect(board.titles('To Do')).toHaveText(['One', 'Two', 'Three'])
  await board.reload()
  await expect(board.titles('To Do')).toHaveText(['One', 'Two', 'Three'])
})

test('clicking away keeps a half typed task', async ({ board, page }) => {
  await board.startEmpty()
  await page.keyboard.type('Nearly lost')
  await page.getByRole('heading', { name: 'Done' }).click()
  await expect(board.titles('To Do')).toHaveText(['Nearly lost'])
})

test('a task can be created with every detail', async ({ board, page }) => {
  await board.dealSample()
  await page.keyboard.press('n')
  await page.getByLabel('Title', { exact: true }).fill('Plan the launch')
  await page.getByLabel('Description').fill('Checklist at https://example.com/launch')
  await page.getByRole('button', { name: 'Priority: Normal' }).click()
  await page.getByRole('radio', { name: 'High' }).click()
  await page.getByRole('button', { name: /^Assignees/ }).click()
  await page.getByRole('checkbox', { name: 'Theo Park' }).click()
  await page.keyboard.press('Escape')
  await board.button('Create task').click()
  await board.reload()
  await board.card('Plan the launch').click()
  await expect(page).toHaveTitle('Plan the launch - Sidequest')
  const panel = page.getByRole('dialog')
  await expect(panel).toContainText('High')
  await expect(panel).toContainText('Theo Park')
  await expect(panel.getByRole('link', { name: 'example.com/launch' })).toHaveAttribute(
    'href',
    'https://example.com/launch',
  )
})

test('text being typed is saved when the panel closes', async ({ board, page }) => {
  await board.dealSample()
  await board.card('Boss fight').click()
  await page.getByLabel('Description').fill('Slower, with drums')
  await board.button('Close').click()
  await board.reload()
  await board.card('Boss fight').click()
  await expect(page.getByLabel('Description')).toHaveValue('Slower, with drums')
})

test('a deleted task comes back with its comments', async ({ board, page }) => {
  await board.dealSample()
  await board.card('Save file').click()
  await board.button('Delete task').click()
  await expect(page.locator('[data-card]')).toHaveCount(10)
  await board.button('Undo').click()
  await expect(page.locator('[data-card]')).toHaveCount(11)
  await board.reload()
  await board.card('Save file').click()
  await expect(page.getByRole('dialog')).toContainText('Reproduced it')
})

test('a deleted task stays deleted without undo', async ({ board, page }) => {
  await board.dealSample()
  await board.card('Save file').click()
  await board.button('Delete task').click()
  await board.reload()
  await expect(page.locator('[data-card]')).toHaveCount(10)
})

test('a deleted comment can be brought back in place', async ({ board, page }) => {
  await board.dealSample()
  await board.card('Save file').click()
  const panel = page.getByRole('dialog')
  await panel.getByText('Reproduced it').hover()
  await panel.getByRole('button', { name: 'Delete comment' }).first().click()
  await expect(panel.getByText('Reproduced it')).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Undo' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(panel.locator('ol p').first()).toContainText('Reproduced it')
})

test('filters narrow the board, explain an empty result and survive a reload', async ({ board, page }) => {
  await board.dealSample()
  await page.keyboard.press('/')
  await page.keyboard.type('menu')
  await expect(page.locator('[data-card]')).toHaveCount(1)
  await board.reload()
  await expect(page.locator('[data-card]')).toHaveCount(1)
  await page.getByPlaceholder('Search tasks').fill('nothing like this')
  await expect(page.locator('.bystander .face[data-mood="unsure"]')).toHaveCount(4)
  await expect(page.getByText('No task matches these filters')).toBeVisible()
  await board.button('Clear filters').click()
  await expect(page.locator('[data-card]')).toHaveCount(11)
})

test('a new task that the filters hide is explained', async ({ board, page }) => {
  await board.dealSample()
  await page.getByPlaceholder('Search tasks').fill('menu')
  await page.keyboard.press('Tab')
  await page.keyboard.press('n')
  await page.keyboard.type('Something else')
  await page.keyboard.press('Enter')
  await expect(page.getByText('your filters hide it')).toBeVisible()
})

test('teammates who do not fit in the header are counted', async ({ board, page }) => {
  await board.dealSample()
  await board.button('Manage team').click()
  for (const name of ['Ana', 'Ben', 'Cho', 'Dee']) {
    await page.getByPlaceholder('Name').fill(name)
    await page.keyboard.press('Enter')
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('list', { name: 'Team' }).getByRole('listitem')).toHaveCount(6)
  await expect(page.getByRole('button', { name: '+3 more teammates' })).toBeVisible()
})
