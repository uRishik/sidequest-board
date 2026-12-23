import { expect, test as base, type Locator, type Page, type Request } from '@playwright/test'

type Column = 'To Do' | 'In Progress' | 'In Review' | 'Done'

/** What a person sees and does on the board, in their words. */
export class BoardPage {
  readonly page: Page
  private readonly open = new Set<Request>()
  private lastChange = Date.now()

  constructor(page: Page) {
    this.page = page
    const track = (change: (request: Request) => void) => (request: Request) => {
      if (!request.url().includes('/rest/v1/')) return
      change(request)
      this.lastChange = Date.now()
    }
    page.on(
      'request',
      track((r) => this.open.add(r)),
    )
    page.on(
      'requestfinished',
      track((r) => this.open.delete(r)),
    )
    page.on(
      'requestfailed',
      track((r) => this.open.delete(r)),
    )
  }

  card = (title: string) => this.page.locator('[data-card]', { hasText: title }).first()
  column = (name: Column) => this.page.getByRole('region', { name })
  titles = (name: Column) => this.column(name).locator('[data-card] .line-clamp-3')
  button = (name: string) => this.page.getByRole('button', { name, exact: true })

  async dealSample() {
    await this.page.goto('/')
    await this.button('Deal a sample board').click()
    await expect(this.page.locator('[data-card]')).toHaveCount(11)
    await expect(this.page.locator('[data-dealing]')).toHaveCount(0)
  }

  async startEmpty() {
    await this.page.goto('/')
    await this.button('Start with an empty one').click()
    await expect(this.page.getByPlaceholder('What needs doing?')).toBeFocused()
  }

  /** Resolves once nothing is left to save or read. */
  async settle() {
    await expect.poll(() => this.open.size === 0 && Date.now() - this.lastChange > 500, { timeout: 10_000 }).toBe(true)
  }

  async reload() {
    await this.settle()
    await this.page.reload()
    await expect(this.page.locator('[data-card]').first()).toBeVisible()
  }

  async drag(from: Locator, to: Locator) {
    const [a, b] = [(await from.boundingBox())!, (await to.boundingBox())!]
    await this.page.mouse.move(a.x + 60, a.y + 20)
    await this.page.mouse.down()
    await this.page.mouse.move(b.x + 60, b.y + 24, { steps: 15 })
    await this.page.mouse.move(b.x + 62, b.y + 24, { steps: 3 })
    await this.page.mouse.up()
  }

  /** Makes every save fail: refused by the server, or cut off on the way. */
  async breakSaves(how: 'refused' | 'cut off') {
    await this.page.route('**/rest/v1/**', async (route) => {
      if (route.request().method() === 'GET') return route.continue()
      if (how === 'cut off') return route.abort('connectionfailed')
      await this.page.waitForTimeout(500) // long enough to see the change first
      return route.fulfill({
        status: 500,
        headers: { 'access-control-allow-origin': '*' },
        json: { code: 'XX000', message: 'boom' },
      })
    })
  }

  repair = () => this.page.unrouteAll()
}

export const test = base.extend<{ board: BoardPage }>({
  board: ({ page }, provide) => provide(new BoardPage(page)),
})
export { expect }
