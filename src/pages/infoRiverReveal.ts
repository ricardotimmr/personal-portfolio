export type RiverPoint = { x: number; y: number }

const MARKER_RESPONSE_MS = 44
const MARKER_SETTLE_DISTANCE = 0.35

function smoothstep(value: number) {
  const clamped = Math.max(0, Math.min(1, value))
  return clamped * clamped * (3 - 2 * clamped)
}

export function getStationReveal(distance: number, rowHeight: number, viewportHeight: number) {
  const distanceFromCard = Math.max(0, Math.abs(distance) - rowHeight / 2)
  const fadeDistance = viewportHeight * (distance < 0 ? 0.35 : 0.27)

  return {
    opacity: 1 - smoothstep((distanceFromCard - viewportHeight * 0.025) / fadeDistance),
    highlight: 1 - smoothstep(Math.abs(distance) / (viewportHeight * 0.19)),
  }
}

export function buildRiverPath(points: RiverPoint[]) {
  if (points.length === 0) return ''

  let path = `M ${points[0].x} ${points[0].y}`
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1]
    const end = points[index]
    const middleY = (start.y + end.y) / 2
    path += ` C ${start.x} ${middleY}, ${end.x} ${middleY}, ${end.x} ${end.y}`
  }
  return path
}

// Samples are equally spaced along the path and ordered by increasing height.
export function getRiverProgress(sampleY: number[], readingY: number) {
  const end = sampleY.length - 1
  if (end < 1 || readingY >= sampleY[end]) return 1
  if (readingY <= sampleY[0]) return 0

  let lower = 0
  let upper = end
  while (upper - lower > 1) {
    const middle = Math.floor((upper + lower) / 2)
    if (sampleY[middle] <= readingY) lower = middle
    else upper = middle
  }

  const fraction = (readingY - sampleY[lower]) / (sampleY[upper] - sampleY[lower])
  return (lower + fraction) / end
}

// Interpolate among the cached path samples without asking the SVG for geometry during scroll.
export function getRiverPoint(samples: RiverPoint[], progress: number) {
  const index = progress * (samples.length - 1)
  const start = Math.min(samples.length - 2, Math.floor(index))
  const fraction = index - start
  const from = samples[start]
  const to = samples[start + 1]

  return {
    x: from.x + (to.x - from.x) * fraction,
    y: from.y + (to.y - from.y) * fraction,
  }
}

export function stepRiverMarker(current: number, target: number, elapsedMs: number, pathLength: number) {
  const remaining = (current - target) * Math.exp(-elapsedMs / MARKER_RESPONSE_MS)
  return Math.abs(remaining) * pathLength <= MARKER_SETTLE_DISTANCE ? target : target + remaining
}

export function getRiverMarkerPose(samples: RiverPoint[], progress: number, pathLength: number) {
  const position = getRiverPoint(samples, progress)
  const lookAhead = 9 / pathLength
  const before = getRiverPoint(samples, Math.max(0, progress - lookAhead))
  const after = getRiverPoint(samples, Math.min(1, progress + lookAhead))
  const angle = Math.atan2(before.x - after.x, after.y - before.y) * 180 / Math.PI

  return { ...position, angle }
}
