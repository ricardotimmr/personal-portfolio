import { expect, test, type Locator, type Page } from '@playwright/test'

const PROJECT_PATH = '/work/varia-praxisprojekt'
const DEMO_PATH = `${PROJECT_PATH}#varia-demo`
const PLAYER_CHUNK = /\/assets\/VariaModule-[^/]+\.js$/
const PRODUCT_IMAGE = /\/assets\/field-speaker-(640|1280)-[^/]+\.webp$/

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('portfolio:intro-played', '1'))
})

const tab = (page: Page, browserName: string) => page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')

async function expectImageAlignment(demo: Locator) {
  await expect.poll(() => demo.locator('.varia-module__image-frame img')
    .evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)

  const geometry = await demo.locator('.varia-module__image-frame').evaluate((frame) => {
    const image = frame.querySelector('img')!
    const area = image.getBoundingClientRect()
    const scale = Math.max(area.width / image.naturalWidth, area.height / image.naturalHeight)
    const sourceWidth = image.naturalWidth * scale
    const sourceHeight = image.naturalHeight * scale
    const left = area.left + (area.width - sourceWidth) / 2
    const top = area.top + (area.height - sourceHeight) / 2
    const features = [[0.45, 0.3], [0.4, 0.6], [0.815, 0.55]]
    const buttons = [...frame.querySelectorAll('button')].map((button) => button.getBoundingClientRect())

    return buttons.map((box, index) => {
      const [x, y] = features[index]
      const distance = Math.hypot(box.left + box.width / 2 - left - x * sourceWidth,
        box.top + box.height / 2 - top - y * sourceHeight)
      return {
        aligned: distance <= 2,
        insideImage: box.left >= area.left - 1 && box.right <= area.right + 1
          && box.top >= area.top - 1 && box.bottom <= area.bottom + 1,
        touchSize: box.width >= 44 && box.height >= 44,
        clearOfOtherButtons: buttons.every((other, otherIndex) => otherIndex === index
          || box.bottom <= other.top || box.top >= other.bottom || box.right <= other.left || box.left >= other.right),
      }
    })
  })

  expect(geometry).toEqual(Array(3).fill({
    aligned: true, insideImage: true, touchSize: true, clearOfOtherButtons: true,
  }))
}

test('the Varia player and photo are deferred and the minimap contains a static preview', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 })
  const downloads: string[] = []
  page.on('request', (request) => {
    if (PLAYER_CHUNK.test(request.url()) || PRODUCT_IMAGE.test(request.url())) downloads.push(request.url())
  })

  await page.goto('/work/shrinkify-entwicklungsprojekt')
  await expect(page.locator('#varia-demo')).toHaveCount(0)

  await page.goto(PROJECT_PATH)
  const demo = page.getByRole('region', { name: 'Explore the product module' })
  await expect(demo).not.toBeInViewport()
  await expect(demo.getByRole('button')).toHaveCount(0)
  expect(downloads).toEqual([])
  expect(await demo.evaluate((element) => element.previousElementSibling?.classList.contains('project-detail-overview--right')))
    .toBe(true)

  await demo.scrollIntoViewIfNeeded()
  await expect(demo.getByRole('button')).toHaveCount(3)
  await expectImageAlignment(demo)
  expect(downloads.filter((url) => PLAYER_CHUNK.test(url))).toHaveLength(1)
  expect(downloads.some((url) => PRODUCT_IMAGE.test(url))).toBe(true)

  const miniature = page.locator('.project-scroll-minimap__static')
  await expect(miniature).toHaveText('Explore the product module')
  await expect(miniature.locator('button, input, img, a, [id]')).toHaveCount(0)
  await expect(page.locator('#varia-demo')).toHaveCount(1)
  await expect(demo.getByRole('link', { name: 'Open the Varia prototype' }))
    .toHaveAttribute('href', 'https://praxisprojekt-2025-varia.vercel.app/')
})

test('the detail remains selected when the accent and crop change', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(DEMO_PATH)
  const demo = page.locator('#varia-demo')
  const preview = demo.locator('.varia-module__preview')
  const carry = demo.getByRole('button', { name: '3. Carry loop' })
  const detail = demo.locator('.varia-module__detail')

  await expect(demo).toBeFocused()
  await expect(demo.getByRole('link')).toBeAttached()
  await expect(demo.getByRole('heading', { name: 'Volume dial' })).toBeVisible()
  await expectImageAlignment(demo)

  const boxes = () => preview.evaluate((element) => {
    const image = element.querySelector('.varia-module__image-frame')!.getBoundingClientRect()
    const text = element.querySelector('.varia-module__detail')!.getBoundingClientRect()
    return { beside: text.left >= image.right - 1, below: text.top >= image.bottom - 1, ratio: image.width / image.height }
  })
  const wide = await boxes()
  expect(wide.beside).toBe(true)
  expect(wide.ratio).toBeCloseTo(16 / 9)

  await carry.click()
  await page.mouse.move(10, 500)
  await expect(carry).toHaveAttribute('aria-pressed', 'true')
  await expect(detail.getByRole('heading', { name: 'Carry loop' })).toBeVisible()
  await expect(detail).toHaveAttribute('aria-live', 'polite')

  await demo.getByRole('radio', { name: 'Indigo' }).check()
  await demo.getByRole('radio', { name: 'Compact' }).check()
  await expect(carry).toHaveAttribute('aria-pressed', 'true')
  await expect(detail.getByRole('heading', { name: 'Carry loop' })).toBeVisible()
  await expect(carry.locator('span')).toHaveCSS('background-color', 'rgb(51, 78, 179)')
  const compact = await boxes()
  expect(compact.below).toBe(true)
  expect(compact.ratio).toBeCloseTo(4 / 3)
  await expectImageAlignment(demo)

  await demo.getByRole('radio', { name: 'Ember' }).check()
  await demo.getByRole('radio', { name: 'Wide' }).check()
  await expect(carry.locator('span')).toHaveCSS('background-color', 'rgb(180, 55, 25)')
  await expect(carry).toHaveAttribute('aria-pressed', 'true')
  await expectImageAlignment(demo)
})

test('the fragment and all controls work with keyboard focus', async ({ page, browserName }) => {
  await page.goto(DEMO_PATH)
  const demo = page.locator('#varia-demo')
  const ember = demo.getByRole('radio', { name: 'Ember' })
  const indigo = demo.getByRole('radio', { name: 'Indigo' })
  const wide = demo.getByRole('radio', { name: 'Wide' })
  const compact = demo.getByRole('radio', { name: 'Compact' })
  const dial = demo.getByRole('button', { name: '1. Volume dial' })
  const grille = demo.getByRole('button', { name: '2. Speaker grille' })

  await expect(demo).toBeFocused()
  await expect(dial).toBeVisible()
  await tab(page, browserName)
  await expect(ember).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(indigo).toBeChecked()
  await tab(page, browserName)
  await expect(wide).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(compact).toBeChecked()

  await tab(page, browserName)
  await expect(dial).toBeFocused()
  await tab(page, browserName)
  await expect(grille).toBeFocused()
  await page.keyboard.press('Space')
  await expect(grille).toBeFocused()
  await expect(grille).toHaveAttribute('aria-pressed', 'true')
  await expect(demo.getByRole('heading', { name: 'Speaker grille' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(grille).toHaveAttribute('aria-pressed', 'true')
})

test('the rest of Varia remains available when the demo chunk fails', async ({ page }) => {
  await page.route(PLAYER_CHUNK, (route) => route.abort())
  await page.goto(DEMO_PATH)
  const demo = page.locator('#varia-demo')
  await expect(demo.getByRole('status')).toHaveText('The preview could not load.')
  await expect(demo.getByRole('link', { name: 'Open the Varia prototype' })).toBeVisible()
  await expect(page.getByText('[PROCESS]', { exact: true }).first()).toBeVisible()
})

test.describe('narrow touch screens', () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true })

  test('both crops and all touch controls stay usable with larger text in dark mode', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rt-site-theme', 'dark'))
    await page.goto(DEMO_PATH)
    const demo = page.locator('#varia-demo')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.evaluate(() => { document.documentElement.style.fontSize = '150%' })

    await expectImageAlignment(demo)
    await demo.getByText('Compact', { exact: true }).tap()
    await demo.getByText('Indigo', { exact: true }).tap()
    await expectImageAlignment(demo)
    for (const [label, title] of [
      ['2. Speaker grille', 'Speaker grille'],
      ['3. Carry loop', 'Carry loop'],
      ['1. Volume dial', 'Volume dial'],
    ]) {
      const point = demo.getByRole('button', { name: label })
      await point.tap()
      await expect(point).toHaveAttribute('aria-pressed', 'true')
      await expect(demo.getByRole('heading', { name: title })).toBeVisible()
    }

    expect(await demo.evaluate((element) => [...element.querySelectorAll('fieldset, label, img, button, .varia-module__detail')]
      .every((child) => {
        const { left, right } = child.getBoundingClientRect()
        return left >= 0 && right <= innerWidth
      }))).toBe(true)
  })
})
