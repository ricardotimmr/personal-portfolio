import { describe, expect, it } from 'vitest'
import { buildRiverPath, getRiverMarkerPose, getRiverPoint, getRiverProgress, getStationReveal, stepRiverMarker } from '../../src/pages/infoRiverReveal'

describe('info river geometry', () => {
  it('passes through every measured anchor with increasing control point heights', () => {
    expect(buildRiverPath([{ x: 23, y: 8 }, { x: 23, y: 64 }, { x: 44, y: 151 }])).toBe(
      'M 23 8 C 23 36, 23 36, 23 64 C 23 107.5, 44 107.5, 44 151',
    )
  })

  it('interpolates distance along the curve from nonuniform height samples', () => {
    const sampleY = [10, 50, 62, 170]
    expect(getRiverProgress(sampleY, 1)).toBe(0)
    expect(getRiverProgress(sampleY, 50)).toBeCloseTo(1 / 3)
    expect(getRiverProgress(sampleY, 56)).toBeCloseTo(0.5)
    expect(getRiverProgress(sampleY, 180)).toBe(1)
  })

  it('shows the road in full without a measurable path', () => {
    expect(getRiverProgress([], 40)).toBe(1)
    expect(getRiverProgress([10], 40)).toBe(1)
  })

  it('moves smoothly between cached path samples and reaches the endpoints', () => {
    const samples = [{ x: 10, y: 0 }, { x: 30, y: 50 }, { x: 20, y: 100 }]
    expect(getRiverPoint(samples, 0)).toEqual(samples[0])
    expect(getRiverPoint(samples, 0.25)).toEqual({ x: 20, y: 25 })
    expect(getRiverPoint(samples, 1)).toEqual(samples[2])
  })

  it('aligns the front of the bike with the path', () => {
    const right = getRiverMarkerPose([{ x: 0, y: 0 }, { x: 50, y: 50 }], 0.5, Math.hypot(50, 50))
    const left = getRiverMarkerPose([{ x: 50, y: 0 }, { x: 0, y: 50 }], 0.5, Math.hypot(50, 50))
    expect(right).toMatchObject({ x: 25, y: 25 })
    expect(right.angle).toBeCloseTo(-45)
    expect(left.angle).toBeCloseTo(45)
  })

  it('eases toward the target independently of the refresh rate and settles exactly', () => {
    const first = stepRiverMarker(0.25, 0.75, 1000 / 120, 1800)
    const twice = stepRiverMarker(first, 0.75, 1000 / 120, 1800)
    const once = stepRiverMarker(0.25, 0.75, 1000 / 60, 1800)
    expect(first).toBeGreaterThan(0.25)
    expect(first).toBeLessThan(0.75)
    expect(once).toBeCloseTo(twice, 10)
    expect(stepRiverMarker(0.75, 0.25, 1000 / 60, 1800)).toBeCloseTo(1 - once, 10)
    expect(stepRiverMarker(0.75, 0.25, 400, 1800)).toBe(0.25)
  })

  it('fades stations on both sides of the reading line and gives tall cards more space', () => {
    expect(getStationReveal(0, 100, 800)).toEqual({ opacity: 1, highlight: 1 })
    expect(getStationReveal(-400, 100, 800).opacity).toBe(0)
    expect(getStationReveal(400, 100, 800).opacity).toBe(0)

    const approaching = getStationReveal(140, 100, 800)
    expect(approaching.opacity).toBeGreaterThan(0)
    expect(approaching.opacity).toBeLessThan(1)
    expect(getStationReveal(60, 100, 800).highlight).toBeGreaterThan(approaching.highlight)
    expect(getStationReveal(140, 240, 800).opacity).toBe(1)
  })
})
