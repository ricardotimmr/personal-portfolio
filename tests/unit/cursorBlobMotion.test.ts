import { describe, expect, it } from 'vitest'
import {
  getCursorFollowWeight,
  getTargetDeformation,
  referenceFrameMs,
  stepCursorSpring,
  turnCursorToward,
} from '../../src/components/overlay/CursorTrail/cursorBlobMotion'

describe('cursor blob motion', () => {
  it('covers the same distance at 60 and 120 Hz', () => {
    const weightAt60Hz = getCursorFollowWeight(referenceFrameMs)
    const weightAt120Hz = getCursorFollowWeight(referenceFrameMs / 2)

    expect(weightAt60Hz).toBeCloseTo(0.2)
    expect(1 - (1 - weightAt120Hz) ** 2).toBeCloseTo(weightAt60Hz, 10)
  })

  it('leaves slow motion round and caps the deformation at high speed', () => {
    expect(getTargetDeformation(50)).toBe(0)
    expect(getTargetDeformation(120)).toBeLessThan(getTargetDeformation(700))
    expect(getTargetDeformation(1600)).toBe(1)
  })

  it('relaxes without overshoot and yields the same spring state at both frame rates', () => {
    const start = stepCursorSpring(0, 0, 1, 200)
    const fullFrame = stepCursorSpring(start.stretch, start.velocity, 0, referenceFrameMs)
    const halfFrame = stepCursorSpring(start.stretch, start.velocity, 0, referenceFrameMs / 2)
    const twoHalfFrames = stepCursorSpring(halfFrame.stretch, halfFrame.velocity, 0, referenceFrameMs / 2)

    expect(twoHalfFrames.stretch).toBeCloseTo(fullFrame.stretch, 10)
    expect(twoHalfFrames.velocity).toBeCloseTo(fullFrame.velocity, 10)
    const settled = stepCursorSpring(start.stretch, start.velocity, 0, 300)
    expect(settled.stretch).toBeGreaterThan(0)
    expect(settled.stretch).toBeLessThan(0.01)
  })

  it('takes the shortest turn across the angle wrap', () => {
    const justBeforePi = 179 * Math.PI / 180
    expect(turnCursorToward(justBeforePi, -justBeforePi, 0.5)).toBeCloseTo(Math.PI)
  })
})
