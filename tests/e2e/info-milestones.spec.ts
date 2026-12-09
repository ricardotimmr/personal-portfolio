import { expect, test, type Page } from '@playwright/test'

const STATION_IDS = [
  'top-it-recruiting',
  'top-it-sales',
  'bachelor-start',
  'shrinkify',
  'varia',
  'ferchau',
  'uiux-frontend',
  'ferchau-portal-management',
]

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('portfolio:intro-played', '1')
  })
})

const getRoadOffset = (page: Page) =>
  page.locator('.info-river-path--progress').evaluate((path) => parseFloat(getComputedStyle(path).strokeDashoffset))

async function getStationLayout(page: Page) {
  return page.locator('.info-river-track').evaluate((track) => {
    const path = track.querySelector<SVGPathElement>('.info-river-path--outer')!
    const screenTransform = path.getScreenCTM()!
    const pathLength = path.getTotalLength()
    const rows = [...track.querySelectorAll('.info-river-station')]
    let previousBottom = -Infinity

    return rows.map((row) => {
      const card = row.querySelector<HTMLElement>('.info-river-station__card')!
      const box = card.getBoundingClientRect()
      const dot = row.querySelector('.info-river-station__dot')!.getBoundingClientRect()
      const x = dot.left + dot.width / 2
      const y = dot.top + dot.height / 2
      let start = 0
      let end = pathLength

      for (let iteration = 0; iteration < 23; iteration += 1) {
        const middle = (start + end) / 2
        if (path.getPointAtLength(middle).matrixTransform(screenTransform).y < y) start = middle
        else end = middle
      }

      const point = path.getPointAtLength((start + end) / 2).matrixTransform(screenTransform)
      const measurement = {
        id: card.id,
        markerX: Math.round(x),
        markerDistance: Math.hypot(point.x - x, point.y - y),
        fitsViewport: box.left >= 0 && box.right <= innerWidth
          && [...card.children].every((child) => child.scrollWidth <= child.clientWidth + 1),
        clearsPrevious: box.top > previousBottom,
        side: box.left > x ? 'right' : 'left',
      }
      previousBottom = box.bottom
      return measurement
    })
  })
}

test('info station cards and the road stay aligned through resizing and larger text', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'INFO' }).click()
  await expect(page).toHaveURL(/\/info$/)
  await expect(page.getByRole('region', { name: '[MILESTONES]' }).getByRole('listitem')).toHaveCount(8)

  const expectLayout = async (width: number) => {
    await expect.poll(async () => {
      const stations = await getStationLayout(page)
      return stations.map(({ id, markerDistance, fitsViewport, clearsPrevious, side }) => ({
        id, aligned: markerDistance <= 2, fitsViewport, clearsPrevious, side,
      }))
    }).toEqual(STATION_IDS.map((id, index) => ({
      id, aligned: true, fitsViewport: true, clearsPrevious: true,
      side: width <= 980 || index % 2 === 1 ? 'right' : 'left',
    })))

    if (width === 1440 || width === 390) {
      const positions = (await getStationLayout(page)).map(({ markerX }) => markerX)
      expect(new Set(positions).size).toBeGreaterThanOrEqual(6)
    }
  }

  for (const width of [1440, 981, 980, 680, 390, 320, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expectLayout(width)
  }

  await page.setViewportSize({ width: 320, height: 900 })
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '175%'
    const title = document.querySelector('#bachelor-start h3')!
    title.textContent += ' – Frontend Development and Interaction Design'
  })
  await expectLayout(320)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expectLayout(1440)
})

test('info scroll fades stations and eases the bike along the road in both directions', async ({ page }) => {
  await page.goto('/info')

  const offset = () => getRoadOffset(page)
  const bike = page.locator('.info-river-bike')
  const stationOpacities = () => page.locator('.info-river-station').evaluateAll((rows) =>
    rows.map((row) => Number(getComputedStyle(row).opacity)))
  const bikePose = () => bike.evaluate((element) => {
    const { a, b, m41: x, m42: y } = new DOMMatrixReadOnly(element.style.transform)
    const track = element.closest('.info-river-track')!.getBoundingClientRect()
    return { x, y, angle: Math.atan2(b, a) * 180 / Math.PI, readingY: innerHeight * 0.55 - track.top }
  })
  const moveReadingLine = (fraction: number) => page.locator('.info-river-track').evaluate((track, progress) => {
    const rect = track.getBoundingClientRect()
    window.scrollTo(0, window.scrollY + rect.top + rect.height * progress - innerHeight * 0.55)
  }, fraction)

  await expect.poll(offset).toBe(1)
  await expect(page.locator('.info-river-track__svg')).toHaveCSS('mask-image', /^linear-gradient/)
  await expect.poll(stationOpacities).toEqual(Array(8).fill(0))

  await moveReadingLine(0.55)
  await expect.poll(async () => {
    const { y, readingY } = await bikePose()
    return Math.abs(y - readingY)
  }).toBeLessThan(2)
  const earlier = await bikePose()

  const firstStep = await page.locator('.info-river-track').evaluate(async (track) => {
    const rect = track.getBoundingClientRect()
    const road = track.querySelector<SVGSVGElement>('.info-river-track__svg')!
    const bike = track.querySelector<HTMLElement>('.info-river-bike')!
    const previousOffset = road.style.getPropertyValue('--river-offset')
    window.scrollTo(0, window.scrollY + rect.top + rect.height * 0.6 - innerHeight * 0.55)
    for (let frame = 0; frame < 10 && road.style.getPropertyValue('--river-offset') === previousOffset; frame += 1) {
      await new Promise(requestAnimationFrame)
    }
    return new DOMMatrixReadOnly(bike.style.transform).m42
  })
  expect(firstStep).toBeGreaterThan(earlier.y + 4)

  await expect.poll(offset).toBeGreaterThan(0.25)
  await expect.poll(offset).toBeLessThan(0.55)
  await expect.poll(async () => {
    const { y, readingY } = await bikePose()
    return Math.abs(y - readingY)
  }).toBeLessThan(2)
  const middleOffset = await offset()
  const middle = await bikePose()
  expect(firstStep).toBeLessThan(middle.y - 4)
  expect(middle.x).not.toBe(earlier.x)
  expect(Math.abs(middle.angle - earlier.angle)).toBeGreaterThan(3)
  const opacity = await stationOpacities()
  expect(opacity[0]).toBe(0)
  expect(opacity[7]).toBe(0)
  expect(opacity.some((value) => value > 0 && value < 1)).toBe(true)
  expect(Math.max(...opacity)).toBe(1)

  await moveReadingLine(0.55)
  await expect.poll(offset).toBeGreaterThan(middleOffset)
  await expect.poll(async () => (await bikePose()).x).toBeCloseTo(earlier.x, 0)
  await expect.poll(async () => (await bikePose()).y).toBeCloseTo(earlier.y, 0)

  await moveReadingLine(1)
  await expect.poll(offset).toBe(0)
  const last = await page.locator('#ferchau-portal-management + .info-river-station__anchor').evaluate((anchor) => ({
    x: (anchor as HTMLElement).offsetLeft,
    y: (anchor as HTMLElement).offsetTop,
  }))
  await expect.poll(async () => {
    const { x, y } = await bikePose()
    return Math.hypot(x - last.x, y - last.y)
  }).toBeLessThan(2)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await moveReadingLine(0)
  await expect.poll(offset).toBe(0)
  await expect(bike).toBeHidden()
  await expect.poll(stationOpacities).toEqual(Array(8).fill(1))
})

for (const mode of ['reduced motion', 'static fallback'] as const) {
  test(`info shows the whole road and all stations with ${mode}`, async ({ page }) => {
    if (mode === 'reduced motion') {
      await page.emulateMedia({ reducedMotion: 'reduce' })
    } else {
      await page.addInitScript(() => {
        Object.defineProperty(SVGPathElement.prototype, 'getTotalLength', { value: undefined })
      })
    }

    await page.goto('/info')
    await expect(page.locator('.info-river-station__card')).toHaveCount(8)
    for (const card of await page.locator('.info-river-station__card').all()) {
      await expect(card).toBeVisible()
    }
    await expect.poll(() => getRoadOffset(page)).toBe(0)
    await expect(page.locator('.info-river-track__svg')).toHaveCSS('mask-image', 'none')
    await expect(page.locator('.info-river-path--outer')).toHaveAttribute('d', /^M /)
  })
}

test('info station fragments open the target and support history within the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 })
  await page.goto('/info#ferchau-portal-management')
  const last = page.locator('#ferchau-portal-management')
  await expect(last).toBeFocused()
  await expect(last).toBeInViewport()
  await expect(page.locator('.info-river-station:focus-within')).toHaveCSS('opacity', '1')
  await expect.poll(() => last.evaluate((card) => card.getBoundingClientRect().top)).toBeGreaterThan(75)

  await page.evaluate(() => { window.location.hash = 'shrinkify' })
  const shrinkify = page.locator('#shrinkify')
  await expect(shrinkify).toBeFocused()
  await expect(shrinkify).toBeInViewport()
  await expect(page.locator('.page-transition')).not.toHaveClass(/is-transitioning/)
  await page.goBack()
  await expect(last).toBeInViewport()
  await page.goForward()
  await expect(shrinkify).toBeInViewport()
})

test('returning from a case study restores the station scroll position', async ({ page, browserName }) => {
  await page.goto('/info')
  const shrinkify = page.getByRole('link', { name: /view case study for shrinkify/i })
  const varia = page.getByRole('link', { name: /view case study for varia/i })
  await expect(shrinkify).toHaveAttribute('href', '/work/shrinkify-entwicklungsprojekt')
  await expect(varia).toHaveAttribute('href', '/work/varia-praxisprojekt')

  await shrinkify.focus()
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(varia).toBeFocused()
  await expect(varia).toBeInViewport()
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab')
  await expect(shrinkify).toBeFocused()
  await expect(shrinkify).toBeInViewport()
  const position = await page.evaluate(() => window.scrollY)

  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/work\/shrinkify-entwicklungsprojekt$/)
  await expect(page.locator('.page-transition__current > .project-detail-page')).toBeVisible()
  await expect(page.locator('.page-transition')).not.toHaveClass(/is-transitioning/)
  await page.goBack()
  await expect(page.locator('.page-transition__current').getByRole('link', { name: /view case study for shrinkify/i }))
    .toBeInViewport()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(position, -1)
})
