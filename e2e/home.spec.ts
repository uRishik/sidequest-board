import { expect, test } from './board'

test('the link opens the home page, also for someone who already has a board', async ({ board, page }) => {
  await board.dealSample()
  await board.settle()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Your move' })).toBeVisible()
  await expect(board.button('Deal a sample board')).toHaveCount(0)
  await board.button('Open your board').click()
  await expect(page.locator('[data-card]')).toHaveCount(11)
  await expect(page).toHaveURL('/board')
  await board.reload()
  await expect(page).toHaveURL('/board')
})

test('links to a task from before the board had its own address still work', async ({ board, page }) => {
  await board.dealSample()
  await board.card('Save file').click()
  await expect(page).toHaveURL(/\/board\?task=/)
  await board.settle()
  await page.goto(page.url().replace('/board?', '/?'))
  await expect(page.getByRole('dialog')).toContainText('Save file is lost')
  await expect(page).toHaveURL(/\/board\?task=/)
})

test('every roll of the die makes a different face, and says which', async ({ board, page }) => {
  await page.goto('/')
  const face = page.locator('.opening .face')
  const says = page.locator('.opening output')
  let before = await face.getAttribute('data-mood')
  for (let roll = 0; roll < 4; roll++) {
    await board.button('Roll the die').click()
    await expect(face).not.toHaveAttribute('data-mood', before!)
    await expect(says).toHaveText(/^(One|Two|Three|Four|Five|Six)\. /)
    before = await face.getAttribute('data-mood')
  }
})

test('a task moves through all four columns as the page scrolls', async ({ page }) => {
  await page.goto('/')
  const story = page.locator('section.story')
  for (const [at, title, mood] of [
    [0.05, 'Write it down', 'asleep'],
    [0.4, 'Pick it up', 'awake'],
    [0.6, 'Pass it round', 'unsure'],
    [0.95, 'Put it down', 'pleased'],
  ] as const) {
    await story.evaluate(
      (e, part) =>
        scrollBy({ top: e.getBoundingClientRect().top + (e.clientHeight - innerHeight) * part, behavior: 'instant' }),
      at,
    )
    await expect(story.locator('li[data-now="true"]')).toContainText(title)
    await expect(story.locator('.face')).toHaveAttribute('data-mood', mood)
    await expect(page.getByRole('heading', { name: title })).toBeInViewport({ ratio: 1 })
  }
})

test('the board can also be dealt from the end of the page', async ({ board, page }) => {
  await page.goto('/')
  await board.button('Deal me in').click()
  await expect(page.locator('[data-card]')).toHaveCount(11)
  await expect(page.locator('.curtain')).toHaveCount(0)
  await expect(board.card('Let players remap')).toBeInViewport({ ratio: 1 })
})

test('the logo leads to the home page, and back to the same board', async ({ board, page }) => {
  await board.dealSample()
  for (const back of [() => board.button('Open your board').click(), () => page.goBack()]) {
    await board.button('Sidequest').click()
    await expect(page.getByRole('heading', { name: 'Your move' })).toBeVisible()
    await back()
    await expect(page.locator('[data-card]')).toHaveCount(11)
  }
})

test('nothing on the home page is cut off or covered at any width', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Your move' })).toBeVisible()
  for (const [width, height] of [
    [320, 640],
    [390, 780],
    [600, 860],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1280, 640],
    [1440, 860],
    [1920, 1080],
    [2560, 1300],
  ] as const) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(100)
    const faults = await page.evaluate(() => {
      const box = (e: Element) => e.getBoundingClientRect()
      const name = (e: Element) => e.textContent || e.className
      const text = [...document.querySelectorAll('.home :is(h1, h2, h3, p, a, button, output, .window)')].filter(
        (e) => !e.closest('.hand, .story-tile') && box(e).width > 0,
      )
      const die = box(document.querySelector('.on-head')!)
      return [
        ...(document.documentElement.scrollWidth > innerWidth ? ['the page scrolls sideways'] : []),
        ...text.filter((e) => box(e).right > innerWidth + 1 || box(e).left < -1).map((e) => `cut off: ${name(e)}`),
        ...[...document.querySelectorAll('.opening .words :is(h2, p, button)')]
          .filter((e) => box(e).right > die.left && box(e).bottom > die.top)
          .map((e) => `under the die: ${name(e)}`),
        ...[...document.querySelectorAll('.home-bar :is(h1 > *, a, button)')]
          .filter((bar) =>
            [...document.querySelectorAll('.die, .roll-name')].some(
              (e) =>
                box(bar).width > 0 &&
                box(e).right > box(bar).left &&
                box(e).left < box(bar).right &&
                box(e).top < box(bar).bottom,
            ),
          )
          .map((e) => `the die covers: ${name(e)}`),
        ...(box(document.querySelector('.roll-name')!).right > innerWidth - 12
          ? ['the name of the die touches the edge']
          : []),
        ...(box(document.querySelector('.opening .words button')!).bottom > innerHeight
          ? ['the way in is below the first screen']
          : []),
      ]
    })
    expect(faults, `at ${width} by ${height}`).toEqual([])
  }
})

test('a wrong address says so, and leads back', async ({ board, page }) => {
  await page.goto('/nowhere')
  await expect(page.getByRole('heading', { name: 'Wrong square' })).toBeVisible()
  await board.button('Back to the start').click()
  await expect(page).toHaveURL('/')
  await expect(board.button('Deal a sample board')).toBeEnabled()
})

test('the home page does not wait for the board or the database client to download', async ({ page }) => {
  let letGo = () => {}
  const held = new Promise<void>((resolve) => {
    letGo = resolve
  })
  await page.route(/Workspace|supabase-js/, async (route) => {
    await held
    await route.continue()
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Your move' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Deal a sample board' })).toBeDisabled()
  letGo()
  await expect(page.getByRole('button', { name: 'Deal a sample board' })).toBeEnabled()
})

test('with reduced motion nothing flies, and everything still works', async ({ board, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await board.button('Roll the die').click()
  await expect(page.locator('.opening output')).toHaveText(/^(One|Two|Three|Four|Five|Six)\. /)
  await board.button('Deal a sample board').click()
  await expect(page.locator('[data-card]')).toHaveCount(11)
  expect(await page.locator('.curtain, .confetti, [data-dealing]').count()).toBe(0)
})
