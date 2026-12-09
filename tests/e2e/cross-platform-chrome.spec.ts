import { expect, test } from '@playwright/test'
import projectContent from '../../src/content/projects/projects.json' with { type: 'json' }

const INTRO_SESSION_STORAGE_KEY = 'portfolio:intro-played'
const THEME_STORAGE_KEY = 'rt-site-theme'
const WINDOWS_CHROMIUM_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'

test.beforeEach(async ({ page }) => {
  await page.addInitScript((introStorageKey) => {
    window.sessionStorage.setItem(introStorageKey, '1')
  }, INTRO_SESSION_STORAGE_KEY)
})

test('main routes keep layout within viewport width', async ({ page }) => {
  const routes = ['/', '/work', '/info', '/privacy-policy', '/legal-notice']
  for (const route of routes) {
    await page.goto(route)
    await expect(page.locator('main:not([aria-busy="true"])').first()).toBeVisible()
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth - document.documentElement.clientWidth
    })
    expect(overflow).toBeLessThanOrEqual(1)
  }
})

test('route transitions complete cleanly when navigating to info page', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.site-navbar')).toBeVisible()

  const pageTransition = page.locator('.page-transition')
  await page.getByRole('link', { name: 'INFO' }).click()

  await expect(page).toHaveURL(/\/info$/)
  await expect
    .poll(async () => ((await pageTransition.getAttribute('class')) ?? '').includes('is-transitioning'))
    .toBe(false)
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`legal pages switch languages without blank frames (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })

    for (const [path, germanTitle, englishTitle] of [
      ['/privacy-policy', 'Datenschutzerklärung', 'Privacy Policy'],
      ['/legal-notice', 'Impressum', 'Legal Notice'],
    ]) {
      await page.goto(path)
      const legalPage = page.locator('.page-transition__current .legal-page')
      await expect(legalPage.getByRole('heading', { name: germanTitle, exact: true })).toBeVisible()
      await expect(legalPage).toHaveCSS('background-color', 'rgb(248, 249, 249)')

      for (const [language, title] of [['EN', englishTitle], ['DE', germanTitle]]) {
        const button = legalPage.getByRole('button', { name: language, exact: true })
        const frames = await button.evaluate(async (element: HTMLButtonElement) => {
          const documentRegion = element.closest('.legal-page')?.querySelector('[aria-live="polite"]')
          if (!documentRegion) throw new Error('Missing legal text region')

          element.click()
          const frames = []
          for (let frame = 0; frame < 3; frame++) {
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
            frames.push([...documentRegion.querySelectorAll('.legal-page__locale-content')].map((content) => ({
              heading: content.querySelector('h1')?.textContent,
              opacity: Number(getComputedStyle(content).opacity),
            })))
          }
          return frames
        })

        for (const frame of frames) {
          expect(frame).toHaveLength(1)
          expect(frame[0].heading).toBe(title)
          expect(frame[0].opacity).toBeGreaterThanOrEqual(reducedMotion === 'reduce' ? 1 : 0.7)
        }
        await expect(button).toHaveAttribute('aria-pressed', 'true')
        await expect(legalPage.locator('[aria-live="polite"]')).toHaveAttribute('lang', language.toLowerCase())
      }
    }
  })
}

test('switching legal destinations still waits for the shared styles', async ({ page }) => {
  const stylesheet = '**/assets/LegalPageBundle-*.css'
  let releaseStyles: () => void = () => {}
  const waitForStyles = new Promise<void>((resolve) => {
    releaseStyles = resolve
  })
  await page.route(stylesheet, async (route) => {
    await waitForStyles
    await route.continue()
  })
  await page.goto('/info')

  const currentPage = page.locator('.page-transition__current')
  const incomingPage = page.locator('.page-transition__incoming-layer')
  try {
    const styleRequest = page.waitForRequest(stylesheet)
    await currentPage.locator('.footer-legal__link[href="/privacy-policy"]').click()
    await styleRequest
    await expect(page).toHaveURL(/\/privacy-policy$/)
    await expect(currentPage.locator('.info-page')).toBeVisible()
    await expect(incomingPage).toHaveCount(0)

    await page.goBack()
    await expect(page).toHaveURL(/\/info$/)
    await currentPage.locator('.footer-legal__link[href="/legal-notice"]').click()
    await expect(page).toHaveURL(/\/legal-notice$/)
    await expect(currentPage.locator('.info-page')).toBeVisible()
    await expect(incomingPage).toHaveCount(0)
  } finally {
    releaseStyles()
  }

  await expect(incomingPage.locator('.legal-page')).toHaveCSS('background-color', 'rgb(248, 249, 249)')
  await expect(currentPage.getByRole('heading', { name: 'Impressum', exact: true })).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/info$/)
  await expect(currentPage.locator('.info-page')).toBeVisible()
})

test('going back while legal JavaScript loads cancels the queued transition', async ({ page }) => {
  const script = '**/assets/LegalPageBundle-*.js'
  let releaseScript: () => void = () => {}
  const waitForScript = new Promise<void>((resolve) => {
    releaseScript = resolve
  })
  await page.route(script, async (route) => {
    await waitForScript
    await route.continue()
  })
  await page.goto('/info')

  const currentPage = page.locator('.page-transition__current')
  const scriptRequest = page.waitForRequest(script)
  let scriptUrl: string
  try {
    await currentPage.locator('.footer-legal__link[href="/legal-notice"]').click()
    scriptUrl = (await scriptRequest).url()
    await expect(page).toHaveURL(/\/legal-notice$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/info$/)
    await expect(currentPage.locator('.info-page')).toBeVisible()
  } finally {
    releaseScript()
  }

  await page.evaluate(async (url) => {
    await import(url)
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    })
  }, scriptUrl)
  await expect(page.locator('.page-transition__incoming-layer')).toHaveCount(0)
  await expect(currentPage.locator('.info-page')).toBeVisible()
  await page.goForward()
  await expect(currentPage.getByRole('heading', { name: 'Impressum', exact: true })).toBeVisible()
})

test('a failed legal chunk lets the visitor return to the homepage', async ({ page }) => {
  await page.route('**/assets/LegalPageBundle-*.js', (route) => route.abort())
  await page.goto('/legal-notice')
  await expect(page.getByRole('status')).toHaveText('Die Seite konnte nicht geladen werden. Bitte lade die Seite erneut.')
  await page.getByRole('link', { name: 'Zur Startseite' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.page-transition__current .index-page')).toBeVisible()
})

test('page transition performance fallback toggles for browser-specific profiles', async ({ page }) => {
  await page.goto('/')
  const className = (await page.locator('.page-transition').getAttribute('class')) ?? ''
  const shouldUseFallback = await page.evaluate(() => {
    const userAgent = navigator.userAgent || ''
    const isSafariBrowser =
      /safari\//i.test(userAgent) &&
      !/chrom(e|ium)\//i.test(userAgent) &&
      !/edg\//i.test(userAgent) &&
      !/opr\//i.test(userAgent) &&
      !/firefox\//i.test(userAgent)
    return isSafariBrowser
  })
  expect(className.includes('is-performance-fallback')).toBe(shouldUseFallback)
})

test('theme toggle updates document theme and persists across reload', async ({ page }) => {
  await page.goto('/')
  await page.evaluate((key) => {
    window.localStorage.removeItem(key)
  }, THEME_STORAGE_KEY)
  await page.reload()

  await expect.poll(async () => page.evaluate(() => document.documentElement.dataset.theme)).toBe('light')
  await page.getByRole('button', { name: /switch to dark mode/i }).click()

  await expect.poll(async () => page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
  await expect.poll(async () => page.evaluate((key) => window.localStorage.getItem(key), THEME_STORAGE_KEY)).toBe(
    'dark',
  )

  await page.reload()
  await expect.poll(async () => page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
})

test('navigation hover state animates text swap on desktop browsers', async ({ page }) => {
  await page.goto('/')

  const navLink = page.locator('.nav-menu-link').filter({ hasText: 'WORK' }).first()
  const primaryText = navLink.locator('.nav-text-swap__primary')
  const transformBeforeHover = await primaryText.evaluate((element) => getComputedStyle(element).transform)

  await navLink.hover()

  await expect
    .poll(async () => primaryText.evaluate((element) => getComputedStyle(element).transform))
    .not.toBe(transformBeforeHover)
})

test('cursor trail keeps its catch-up motion and reappears at the pointer', async ({ page }) => {
  await page.goto('/')

  const trail = page.locator('.cursor-trail')
  const trailX = () => trail.evaluate((element) => new DOMMatrixReadOnly(element.style.transform).m41)
  await page.mouse.move(160, 150)
  await expect.poll(trailX).toBe(154)
  await expect.poll(() => trail.evaluate((element) => element.style.opacity)).toBe('1')

  const nextFrameX = await trail.evaluate(async (element) => {
    window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 560, clientY: 150 }))
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))
    return new DOMMatrixReadOnly(element.style.transform).m41
  })
  expect(nextFrameX).toBe(234)
  await expect.poll(trailX).toBeCloseTo(554, 1)

  await page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseleave')))
  await expect.poll(() => trail.evaluate((element) => element.style.opacity)).toBe('0')
  await page.mouse.move(320, 150)
  await expect.poll(trailX).toBe(314)
  await expect.poll(() => trail.evaluate((element) => element.style.opacity)).toBe('1')
})

test('cursor blob tapers along fast movement and recovers its circle', async ({ page }) => {
  await page.goto('/')

  const trail = page.locator('.cursor-trail')
  const circle = trail.locator('circle')
  await page.mouse.move(70, 130)
  await expect(circle).toBeVisible()

  const shapes = await trail.evaluate(async (element) => {
    const path = element.querySelector('path')!
    const blob = element.querySelector('g')!
    let clientX = 70
    let clientY = 130
    const shapes = []

    const readAngle = () => {
      const transforms = blob.transform.baseVal
      return transforms.numberOfItems > 0 ? (transforms.getItem(0).angle + 360) % 360 : 0
    }
    for (const [dx, dy] of [[35, 0], [0, 35], [-35, -35], [35, 35]]) {
      let firstAngle = 0
      for (let frame = 0; frame < 10; frame += 1) {
        clientX += dx
        clientY += dy
        window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX, clientY }))
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))
        if (frame === 0) firstAngle = readAngle()
      }

      const { x, width, height } = path.getBBox()
      shapes.push({ width, height, tail: -x, front: x + width, angle: readAngle(), firstAngle })
    }

    return shapes
  })

  for (const [index, angle] of [0, 90, 225, 45].entries()) {
    const shape = shapes[index]
    expect(shape.width).toBeGreaterThan(14)
    expect(shape.height).toBeLessThan(12)
    expect(shape.tail).toBeGreaterThan(shape.front)
    const angleDifference = ((shape.angle - angle + 540) % 360) - 180
    expect(Math.abs(angleDifference)).toBeLessThan(25)
  }
  const firstReverseStep = ((shapes[3].firstAngle - shapes[2].angle + 540) % 360) - 180
  expect(Math.abs(firstReverseStep)).toBeLessThan(140)

  await expect(circle).toBeVisible()
  await expect(trail.locator('g')).toHaveCSS('display', 'none')
  const bounds = await circle.evaluate((element) => {
    const { width, height } = (element as SVGCircleElement).getBBox()
    return { width, height }
  })
  expect(bounds).toEqual({ width: 12, height: 12 })
})

test('cursor blob responds to motion preference changes and ignores touch movement', async ({ page }) => {
  await page.goto('/')

  const trail = page.locator('.cursor-trail')
  const opacity = () => trail.evaluate((element) => element.style.opacity)
  await page.mouse.move(160, 150)
  await expect.poll(opacity).toBe('1')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(trail).toBeHidden()
  await expect.poll(opacity).toBe('0')
  await page.mouse.move(560, 150)

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(trail).toHaveCSS('display', 'block')
  await page.evaluate(async () => {
    window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', clientX: 460, clientY: 150 }))
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()))
  })
  await expect.poll(opacity).toBe('0')

  await page.mouse.move(320, 150)
  await expect.poll(opacity).toBe('1')
  await expect(trail.locator('circle')).toBeVisible()
})

test('Work shows newest projects first and keeps the panel in sync during scroll and resize', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/work')

  const expectedOrder = [...projectContent].reverse()
  const cards = page.locator('.work-project__media')
  await expect(cards).toHaveCount(expectedOrder.length)
  expect(await cards.evaluateAll((elements) => elements.map((element) => element.getAttribute('href')))).toEqual(
    expectedOrder.map(({ slug }) => `/work/${slug}`),
  )

  const panel = page.locator('.work-project-panel-fixed')
  const layers = panel.locator('.work-project-panel-fixed__layer')
  const copies = layers.locator('.work-project__copy--project')
  const [newest, previous] = expectedOrder.map(({ description }) => description.replace(/\s+/g, ''))
  const panelDescriptions = () =>
    copies.evaluateAll((elements) => elements.map((element) => element.textContent?.replace(/\s+/g, '')))
  await expect.poll(panelDescriptions).toEqual([newest])

  const scrollTo = (y: number) => page.evaluate((position) => window.scrollTo(0, position), y)
  const outgoingOffset = () => layers.first().evaluate((element) => parseFloat(element.style.transform.split(',')[1]))
  const boundaryY = await cards.evaluateAll(([first, second]) => {
    const boundary = (first.getBoundingClientRect().bottom + second.getBoundingClientRect().top) / 2
    return Math.round(window.scrollY + boundary - window.innerHeight / 2)
  })

  await scrollTo(boundaryY)
  await expect.poll(panelDescriptions).toEqual([newest, previous])
  await expect.poll(outgoingOffset).toBeCloseTo(-50, 0)

  await scrollTo(boundaryY + 200)
  await expect.poll(panelDescriptions).toEqual([previous])

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(panel).toHaveClass(/is-faded-out/)

  await scrollTo(boundaryY)
  await expect(panel).not.toHaveClass(/is-faded-out/)
  await expect.poll(panelDescriptions).toEqual([previous, newest])
  await expect.poll(outgoingOffset).toBeCloseTo(50, 0)

  await page.setViewportSize({ width: 1440, height: 1220 })
  await expect.poll(panelDescriptions).toEqual([previous])
})

test('the project minimap mounts above 1100 pixels and follows scroll after resizing', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 })
  await page.goto('/work/shrinkify-entwicklungsprojekt')
  await expect(page.locator('.project-detail-hero')).toBeVisible()

  const minimap = page.locator('.project-scroll-minimap')
  const marker = minimap.locator('.project-scroll-minimap__viewport')
  await expect(minimap).toHaveCount(0)

  await page.setViewportSize({ width: 1101, height: 900 })
  await expect(minimap).toHaveClass(/is-ready/)
  await expect(minimap.locator('.project-scroll-minimap__clone img')).toHaveCount(5)
  await expect(marker).toHaveAttribute('style', /translate3d/)
  const beforeScroll = await marker.evaluate((element) => element.style.transform)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 3))
  await expect.poll(() => marker.evaluate((element) => element.style.transform)).not.toBe(beforeScroll)

  await page.setViewportSize({ width: 1100, height: 900 })
  await expect(minimap).toHaveCount(0)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(minimap).toHaveClass(/is-ready/)
  await expect(minimap.locator('.project-scroll-minimap__clone img')).toHaveCount(5)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/work/varia-praxisprojekt')
  await expect(page.locator('.project-detail-hero')).toBeVisible()
  await expect(minimap).toHaveCount(0)
})

test.describe('cover image sizes at 1x', () => {
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })

  const projects = ['shrinkify-entwicklungsprojekt', 'varia-praxisprojekt', 'pp-trainer']
  const currentSrc = (image: HTMLImageElement) => image.currentSrc

  test('Work and the gallery select cover sizes for their own crop and zoom', async ({ page }) => {
    await page.goto('/work')
    const workCover = (slug: string) => page.locator(`.work-project__media[href="/work/${slug}"] img`)
    for (const slug of projects) {
      await expect.poll(() => workCover(slug).evaluate(currentSrc)).toMatch(/cover-card-w864h864-[^/]+\.avif$/)
    }

    await page.goto('/')
    for (const slug of projects) {
      const cover = page.locator(`.gallery-card[data-project-slug="${slug}"] img`).first()
      await expect.poll(() => cover.evaluate(currentSrc)).toMatch(/gallery-cover-card-w1152h1152-[^/]+\.avif$/)
    }

    const detailCover = page.locator('.project-detail-page > .project-detail-content .project-detail-hero__image')
    for (const slug of projects) {
      await page.goto(`/work/${slug}`)
      await expect.poll(() => detailCover.evaluate(currentSrc)).toMatch(/cover-w1254-[^/]+\.avif$/)
    }
  })

  test('detail covers use the smaller variants on a fresh mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const detailCover = page.locator('.project-detail-page > .project-detail-content .project-detail-hero__image')
    for (const slug of projects) {
      await page.goto(`/work/${slug}`)
      await expect.poll(() => detailCover.evaluate(currentSrc)).toMatch(/cover-card-w576h576-[^/]+\.avif$/)
    }
  })
})

test('PP Trainer opens from Work with its own interface captures and public site link', async ({ page }) => {
  await page.goto('/work')
  const card = page.locator('.work-project__media[href="/work/pp-trainer"]')
  await card.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await card.click()
  await expect(page).toHaveURL(/\/work\/pp-trainer$/)

  const story = page.locator('.project-detail-page > .project-detail-content')
  await expect(story.locator('.project-detail-title')).toHaveText('PP Trainer')
  await expect(story.getByRole('link', { name: 'VISIT PAGE' })).toHaveAttribute(
    'href',
    'https://pp-trainer-web.vercel.app/',
  )

  const captures = story.locator('.project-detail-visual__image')
  await expect(captures).toHaveCount(4)
  for (const [index, slot] of ['01', '02', '03', '04'].entries()) {
    const capture = captures.nth(index)
    await capture.scrollIntoViewIfNeeded()
    await expect.poll(() => capture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    await expect(capture).toHaveAttribute('src', new RegExp(`detail-${slot}-w`))
  }
})

test('gallery preserves project order and alternates card formats across repeated sets', async ({ page }) => {
  await page.goto('/')
  const track = page.locator('.gallery-slider-track')
  const cards = track.locator('.gallery-card')
  await expect(cards.first()).toBeAttached()

  const sequence = await cards.evaluateAll((elements) =>
    elements.map((card) => ({
      landscape: card.classList.contains('gallery-card--landscape'),
      slug: card.getAttribute('data-project-slug'),
    })),
  )

  const projectOrder = [...new Set(sequence.map(({ slug }) => slug))]
  expect(projectOrder.length).toBeGreaterThan(1)
  for (const [index, card] of sequence.entries()) {
    const next = sequence[(index + 1) % sequence.length]
    expect(card.slug).toBe(projectOrder[index % projectOrder.length])
    expect(next.landscape).not.toBe(card.landscape)
  }
  await expect(track.getByRole('article')).toHaveCount(projectOrder.length)
})

test('gallery interaction marker opens when hovering centered card', async ({ page }) => {
  await page.goto('/')

  const viewport = page.locator('.gallery-slider-viewport')
  await viewport.scrollIntoViewIfNeeded()
  const bounds = await viewport.boundingBox()
  expect(bounds).not.toBeNull()

  await page.mouse.move((bounds?.x ?? 0) + (bounds?.width ?? 0) / 2, (bounds?.y ?? 0) + (bounds?.height ?? 0) / 2)

  await expect
    .poll(async () => (await page.locator('.gallery-center-action').getAttribute('class')) ?? '')
    .toContain('gallery-center-action--open')
})

test.describe('windows chromium animation parity', () => {
  test.use({
    userAgent: WINDOWS_CHROMIUM_USER_AGENT,
  })

  test('loader and page transition stay on the full animation path for Windows Chromium', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium')

    await page.addInitScript((introStorageKey) => {
      window.sessionStorage.removeItem(introStorageKey)
    }, INTRO_SESSION_STORAGE_KEY)

    await page.goto('/')

    const loader = page.locator('.initial-loader')
    await expect(loader).not.toHaveClass(/performance-fallback/)
    await expect(page.locator('.app-shell')).toHaveClass(/is-revealed/)

    const pageTransition = page.locator('.page-transition')
    await expect(pageTransition).not.toHaveClass(/is-performance-fallback/)

    await page.getByRole('link', { name: 'INFO' }).click()
    await expect(page).toHaveURL(/\/info$/)
    await expect(page.locator('.page-transition__current .info-page')).toBeVisible()
    await expect(loader).toHaveCount(0)

    const track = page.locator('.info-river-track')
    await track.evaluate((element) => {
      const { top, height } = element.getBoundingClientRect()
      window.scrollTo(0, window.scrollY + top + height / 2 - window.innerHeight * 0.55)
    })

    const progress = track.locator('.info-river-path--progress')
    await expect.poll(() => progress.evaluate((path) => parseFloat(getComputedStyle(path).strokeDashoffset)))
      .toBeCloseTo(0.5, 1)
  })
})

test.describe('mobile gallery', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })

  test('gallery opens the centered project from touch input', async ({ page }) => {
    await page.goto('/')

    const viewport = page.locator('.gallery-slider-viewport')
    await viewport.scrollIntoViewIfNeeded()
    const bounds = await viewport.boundingBox()
    expect(bounds).not.toBeNull()

    const centerX = (bounds?.x ?? 0) + (bounds?.width ?? 0) / 2
    const centerY = (bounds?.y ?? 0) + (bounds?.height ?? 0) / 2

    const centeredProjectSlug = await viewport.evaluate((element) => {
      const rect = element.getBoundingClientRect()
      const centeredCard = document
        .elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        ?.closest('.gallery-card') as HTMLElement | null

      return centeredCard?.dataset.projectSlug ?? null
    })
    expect(centeredProjectSlug).not.toBeNull()

    await page.touchscreen.tap(centerX, centerY)
    await expect(page).toHaveURL(/\/$/)

    await page.waitForTimeout(700)
    await page.touchscreen.tap(centerX, centerY)
    await expect(page).toHaveURL(new RegExp(`/work/${centeredProjectSlug}$`))
  })
})

test('footer contact overlay opens and closes with escape', async ({ page }) => {
  await page.goto('/info')

  const cta = page.locator('.footer-cta-link')
  await cta.scrollIntoViewIfNeeded()
  await cta.click()

  const overlay = page.locator('.footer-contact-overlay')
  await expect(overlay).toHaveClass(/is-open/)

  await page.keyboard.press('Escape')
  await expect(overlay).not.toHaveClass(/is-open/)
})

test('the shared photo loads eagerly on Home and stays off other cold entrances', async ({ page }) => {
  const photoRequests: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.includes('/motion-blur-hero-optimized-')) {
      photoRequests.push(request.url())
    }
  })

  for (const route of ['/work', '/info', '/work/shrinkify-entwicklungsprojekt', '/work/varia-praxisprojekt', '/privacy-policy', '/legal-notice', '/freetime']) {
    await page.goto(route, { waitUntil: 'networkidle' })
    expect(photoRequests, route).toEqual([])
  }

  await page.goto('/', { waitUntil: 'networkidle' })
  expect([...new Set(photoRequests)]).toHaveLength(1)
})

test('the background starts loading before an offscreen footer enters view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })

  for (const route of ['/work', '/info']) {
    await page.goto(route, { waitUntil: 'networkidle' })
    const footer = page.locator('.footer-panel')
    await expect(footer).toHaveCSS('background-image', 'none')

    await footer.evaluate((panel) => {
      const gap = panel.getBoundingClientRect().top - window.innerHeight
      window.scrollTo(0, Math.max(1, Math.floor(gap - 400)))
    })

    await expect(footer).toHaveCSS('background-image', /motion-blur-hero-optimized/)
    expect(await footer.evaluate((panel) => panel.getBoundingClientRect().top - window.innerHeight)).toBeGreaterThan(0)
  }
})

test('Home defers the portrait until the visitor scrolls toward it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  let portraitRequested = false
  const isPortrait = (url: string) => new URL(url).pathname.includes('/personalpicSW-optimized-')
  page.on('request', (request) => {
    if (isPortrait(request.url())) portraitRequested = true
  })

  await page.goto('/', { waitUntil: 'networkidle' })
  expect(portraitRequested).toBe(false)

  const portrait = page.locator('.expertise-photo')
  const portraitResponse = page.waitForResponse((response) => isPortrait(response.url()))
  await portrait.evaluate((image) => {
    const gap = image.getBoundingClientRect().top - window.innerHeight
    window.scrollBy(0, gap - 400)
  })
  expect((await portraitResponse).ok()).toBe(true)
  expect(await portrait.evaluate((image) => image.getBoundingClientRect().top)).toBeGreaterThan(844)
  await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await portrait.scrollIntoViewIfNeeded()
  await expect(portrait).toBeInViewport()
})

test('page-mode wheel deltas are normalized to significant pixel movement', async ({ page }) => {
  await page.goto('/info')

  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })

  await page.evaluate(() => {
    const wheelEvent = new WheelEvent('wheel', {
      bubbles: true,
      cancelable: true,
      deltaY: 1,
      deltaMode: 2,
    })
    window.dispatchEvent(wheelEvent)
  })

  await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeGreaterThan(450)
})
