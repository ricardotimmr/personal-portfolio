import { expect, test, type Locator } from '@playwright/test'

const labPath = '/freetime#cadence-lab'

const rotorState = (rotor: Locator) => rotor.evaluate((element) => {
  const [animation] = element.getAnimations()
  return animation ? { state: animation.playState, rate: animation.playbackRate } : null
})

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('portfolio:intro-played', '1'))
})

test('the cadence lab shares one rate across the keyboard control, crank and trace', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const freetimeLink = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'FREETIME' })
  await freetimeLink.click()
  await expect(page).toHaveURL(/\/freetime$/)
  await expect(page.getByRole('heading', { name: 'Always in motion.' })).toBeVisible()
  await expect(page.locator('.page-transition')).not.toHaveClass(/is-transitioning/)
  await expect(page.getByRole('list', { name: 'The sports I race' }).getByRole('listitem')).toHaveCount(3)

  const lab = page.getByRole('region', { name: 'Cadence lab' })
  const rotor = lab.locator('.cadence-lab__rotor')
  await expect.poll(() => rotorState(rotor)).toMatchObject({ state: 'paused' })

  await page.getByRole('link', { name: 'Try the cadence lab' }).click()
  await expect(page).toHaveURL(/\/freetime#cadence-lab$/)
  await expect(lab).toBeFocused()
  await expect.poll(() => rotorState(rotor)).toEqual({ state: 'running', rate: 80 / 60 })

  const slider = lab.getByRole('slider', { name: 'Simulated cadence' })
  const trace = lab.getByRole('img', { name: /Simulated pedal position/ })
  const firstCurve = await trace.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  await slider.press('Home')
  await expect(slider).toHaveValue('50')
  await expect(lab.locator('output')).toHaveText('50 RPM')
  await expect(lab.getByText('1.20 s', { exact: true })).toBeVisible()
  await expect(trace).toHaveAccessibleName(/3 seconds at 50 revolutions/)
  await expect.poll(() => trace.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(firstCurve)

  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuetext', '51 revolutions per minute')
  await slider.press('End')
  await expect(slider).toHaveValue('110')
  await expect(lab.getByText('0.55 s', { exact: true })).toBeVisible()
  await expect.poll(() => rotorState(rotor)).toEqual({ state: 'running', rate: 110 / 60 })

  await lab.getByRole('button', { name: 'Pause rotation' }).click()
  await expect.poll(() => rotorState(rotor)).toMatchObject({ state: 'paused' })
  await lab.getByRole('button', { name: 'Play rotation' }).click()
  await expect.poll(() => rotorState(rotor)).toMatchObject({ state: 'running' })

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(lab.getByText(/Reduced motion is on/)).toBeVisible()
  await expect.poll(() => rotorState(rotor)).toBeNull()
  await expect(trace).toHaveAccessibleName(/3 seconds at 110 revolutions/)
})

test.describe('cadence on a narrow touch screen', () => {
  test.use({ viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true })

  test('the fragment opens a usable static trace in dark mode', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rt-site-theme', 'dark'))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(labPath)
    await page.addStyleTag({ content: 'html { font-size: 125%; }' })

    const lab = page.getByRole('region', { name: 'Cadence lab' })
    await expect(lab).toBeFocused()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(lab.getByText('50 RPM')).toBeVisible()
    await expect(lab.getByText('110 RPM')).toBeVisible()
    await expect.poll(() => rotorState(lab.locator('.cadence-lab__rotor'))).toBeNull()

    const slider = lab.getByRole('slider', { name: 'Simulated cadence' })
    await slider.scrollIntoViewIfNeeded()
    const sliderBounds = await slider.boundingBox()
    if (!sliderBounds) throw new Error('Missing visible cadence slider')
    await page.touchscreen.tap(sliderBounds.x + sliderBounds.width * 0.85, sliderBounds.y + sliderBounds.height / 2)
    await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(80)
    await expect(lab.getByRole('img', { name: /Simulated pedal position/ })).toHaveAccessibleName(
      new RegExp(`3 seconds at ${await slider.inputValue()} revolutions`),
    )
    expect(await lab.evaluate((section) => [...section.querySelectorAll('input, canvas, a, output')].every((item) => {
      const { left, right } = item.getBoundingClientRect()
      return left >= 0 && right <= window.innerWidth
    }))).toBe(true)
    await expect(lab.getByRole('link', { name: 'Explore the PP Trainer project' })).toHaveAttribute(
      'href',
      '/work/pp-trainer',
    )
  })
})
