import { expect, test, type Page } from '@playwright/test'

const PROJECT_PATH = '/work/semantic-motion-framework'
const LAB_PATH = `${PROJECT_PATH}#motion-demo`
const PLAYER_CHUNK = /\/assets\/MotionLab-[^/]+\.js$/

type RecordedPlay = {
  keyframes: Keyframe[]
  duration: number | string | undefined
}

type LabWindow = Window & { motionLabPlays: RecordedPlay[] }

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('portfolio:intro-played', '1')
    const labWindow = window as LabWindow
    labWindow.motionLabPlays = []
    const animate = Element.prototype.animate
    Element.prototype.animate = function (keyframes, options) {
      if (this.classList.contains('motion-lab__surface') && Array.isArray(keyframes)) {
        const duration = typeof options === 'number' ? options : options?.duration
        labWindow.motionLabPlays.push({ keyframes, duration })
      }
      return animate.call(this, keyframes, options)
    }
  })
})

const plays = (page: Page) => page.evaluate(() => (window as LabWindow).motionLabPlays)
const tab = (page: Page, browserName: string) => page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')

test('the Motion Lab loads near the overview and has a static minimap preview', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 })
  const requests: string[] = []
  page.on('request', (request) => {
    if (PLAYER_CHUNK.test(request.url())) requests.push(request.url())
  })

  await page.goto('/work/shrinkify-entwicklungsprojekt')
  await expect(page.locator('#motion-demo')).toHaveCount(0)

  await page.goto(PROJECT_PATH)
  const lab = page.getByRole('region', { name: 'Try the interaction' })
  await expect(lab).not.toBeInViewport()
  await expect(lab.getByRole('button', { name: 'Save' })).toHaveCount(0)
  expect(requests).toEqual([])

  expect(await lab.evaluate((section) => section.previousElementSibling?.classList.contains('project-detail-overview--right')))
    .toBe(true)
  await lab.scrollIntoViewIfNeeded()
  await expect(lab.getByRole('button', { name: 'Save' })).toBeVisible()
  expect(requests).toHaveLength(1)

  const miniature = page.locator('.project-scroll-minimap__static')
  await expect(miniature).toHaveText('Try the interaction')
  await expect(miniature.locator('button, input, a, [id]')).toHaveCount(0)
  await expect(page.locator('.project-scroll-minimap__clone')).toHaveAttribute('inert', '')
  await expect(page.locator('#motion-demo')).toHaveCount(1)

  const height = () => miniature.evaluate((element) => parseFloat(element.style.height))
  const collapsedHeight = await height()
  await lab.getByText('View code', { exact: true }).click()
  await expect.poll(height).toBeGreaterThan(collapsedHeight)
  await expect.poll(height).toBe(await lab.evaluate((section) => section.offsetHeight))
})

test('the fragment opens and focuses the lab and each keyboard activation plays the chosen mapping', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(LAB_PATH)

  const lab = page.locator('#motion-demo')
  await expect(lab).toBeFocused()
  await expect(lab).toBeInViewport()
  const success = lab.getByRole('radio', { name: 'Success' })
  const error = lab.getByRole('radio', { name: 'Error' })
  const reduced = lab.getByRole('checkbox', { name: 'Reduced motion' })
  const save = lab.getByRole('button', { name: 'Save', exact: true })
  const saved = lab.getByRole('button', { name: 'Saved', exact: true })
  const status = lab.getByRole('status')

  await expect(save).toBeVisible()
  await expect(success).toBeChecked()
  await tab(page, browserName)
  await expect(success).toBeFocused()
  await tab(page, browserName)
  await expect(reduced).toBeFocused()
  await tab(page, browserName)
  await expect(save).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(saved).toBeFocused()
  await expect(saved.locator('svg')).toHaveCount(1)
  await expect(status).toHaveText('Project saved.')
  await expect(status).toHaveAttribute('aria-atomic', 'true')

  await page.keyboard.press('Space')
  await expect(saved).toBeFocused()
  await expect(status).toHaveText('Attempt 2. Project saved.')

  await success.focus()
  await page.keyboard.press('ArrowRight')
  await expect(error).toBeChecked()
  await expect(error).toBeFocused()
  await expect(status).toBeEmpty()
  await tab(page, browserName)
  await tab(page, browserName)
  await expect(save).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(save).toBeFocused()
  await expect(save.locator('svg')).toHaveCount(1)
  await expect(status).toHaveText('Attempt 3. Enter a project name first.')

  const recorded = await plays(page)
  expect(recorded.map(({ duration }) => duration)).toEqual([250, 250, 350])
  expect(recorded[0].keyframes).toEqual([
    { transform: 'scale(1)', offset: 0, easing: 'cubic-bezier(0, 0, 0.2, 1)' },
    { transform: 'scale(1.05)', offset: 0.45, easing: 'cubic-bezier(0, 0, 0.2, 1)' },
    { transform: 'scale(1)', offset: 1, easing: 'cubic-bezier(0, 0, 0.2, 1)' },
  ])
  expect(recorded[2].keyframes.map(({ transform, offset }) => [transform, offset])).toEqual([
    ['translateX(0px)', 0], ['translateX(-8px)', 0.15], ['translateX(8px)', 0.3],
    ['translateX(-8px)', 0.45], ['translateX(8px)', 0.6], ['translateX(-4px)', 0.8], ['translateX(0px)', 1],
  ])

  await lab.getByText('View code', { exact: true }).click()
  const code = lab.locator('pre')
  await expect(code).toContainText('translateX(-8px)')
  await expect(code).toContainText('duration: 350')
  await success.check()
  await expect(code).toContainText('scale(1.05)')
  await expect(code).toContainText('duration: 250')
  await expect(lab.getByRole('link', { name: 'Open the full editor' }))
    .toHaveAttribute('href', 'https://semantic-motion-framework.vercel.app/editor')
})

test('local and system reduced-motion settings keep both outcomes readable without motion', async ({ page }) => {
  await page.goto(LAB_PATH)
  const lab = page.locator('#motion-demo')
  const reduced = lab.getByRole('checkbox', { name: 'Reduced motion' })
  const success = lab.getByRole('radio', { name: 'Success' })
  const error = lab.getByRole('radio', { name: 'Error' })
  const save = lab.getByRole('button', { name: 'Save', exact: true })
  const status = lab.getByRole('status')

  await reduced.check()
  await save.click()
  await expect(status).toHaveText('Project saved.')
  await expect(lab.getByRole('button', { name: 'Saved' }).locator('svg')).toHaveCount(1)
  expect(await plays(page)).toEqual([])

  await error.check()
  await save.click()
  await expect(status).toContainText('Enter a project name first.')
  await expect(save.locator('svg')).toHaveCount(1)
  expect(await plays(page)).toEqual([])

  await reduced.uncheck()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(reduced).toBeChecked()
  await expect(reduced).toBeDisabled()
  await success.check()
  await save.click()
  await expect(status).toContainText('Project saved.')
  await error.check()
  await save.click()
  await expect(status).toContainText('Enter a project name first.')
  expect(await plays(page)).toEqual([])

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(reduced).toBeEnabled()
  await expect(reduced).not.toBeChecked()
  await save.click()
  expect(await plays(page)).toHaveLength(1)

  const motionCanceled = await lab.evaluate((section) => {
    const surface = section.querySelector<HTMLElement>('.motion-lab__surface')!
    const action = section.querySelector<HTMLButtonElement>('.motion-lab__action')!
    const control = section.querySelector<HTMLInputElement>('input[type=checkbox]')!
    action.click()
    const before = surface.getAnimations().length
    control.click()
    return { before, after: surface.getAnimations().length }
  })
  expect(motionCanceled).toEqual({ before: 1, after: 0 })
})

test('the rest of the case study stays available if the player chunk fails', async ({ page }) => {
  await page.route(PLAYER_CHUNK, (route) => route.abort())
  await page.goto(LAB_PATH)

  const lab = page.locator('#motion-demo')
  await expect(lab.getByRole('status')).toHaveText('The preview could not load.')
  await expect(lab.getByRole('link', { name: 'Open the full editor' })).toBeVisible()
  await expect(page.getByText('[PROCESS]', { exact: true }).first()).toBeVisible()
})

test.describe('narrow touch screens', () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true })

  test('the touch controls and code fit at 320 pixels with larger text in dark mode', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rt-site-theme', 'dark'))
    await page.goto(LAB_PATH)
    const lab = page.locator('#motion-demo')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.evaluate(() => { document.documentElement.style.fontSize = '150%' })

    await lab.getByText('Error', { exact: true }).tap()
    await lab.getByRole('button', { name: 'Save', exact: true }).tap()
    await expect(lab.getByRole('status')).toHaveText('Enter a project name first.')
    await lab.getByText('View code', { exact: true }).tap()
    await expect(lab.locator('pre')).toBeVisible()

    const fits = await lab.evaluate((section) => [...section.querySelectorAll('fieldset, label, button, pre')].every((item) => {
      const { left, right } = item.getBoundingClientRect()
      return left >= 0 && right <= innerWidth
    }))
    expect(fits).toBe(true)
  })
})
