export const cursorRadius = 6
export const referenceFrameMs = 1000 / 60
export const deformationStartSpeed = 70

const deformationFullSpeed = 1400
const springFrequency = 24
const circleTangent = 0.55228475

export function getCursorFollowWeight(elapsedMs: number) {
  return 1 - 0.8 ** (elapsedMs / referenceFrameMs)
}

export function getTargetDeformation(speed: number) {
  const scaledSpeed = (speed - deformationStartSpeed) / (deformationFullSpeed - deformationStartSpeed)
  const fraction = Math.min(1, Math.max(0, scaledSpeed))
  return fraction * fraction * (3 - 2 * fraction)
}

export function stepCursorSpring(stretch: number, velocity: number, target: number, elapsedMs: number) {
  const seconds = elapsedMs / 1000
  const offset = stretch - target
  const slope = velocity + springFrequency * offset
  const decay = Math.exp(-springFrequency * seconds)

  return {
    stretch: target + (offset + slope * seconds) * decay,
    velocity: (velocity - springFrequency * slope * seconds) * decay,
  }
}

export function turnCursorToward(angle: number, target: number, weight: number) {
  const difference = target - angle
  return angle + Math.atan2(Math.sin(difference), Math.cos(difference)) * weight
}

export function buildCursorBlobPath(stretch: number) {
  const amount = Math.min(1, Math.max(0, stretch))
  const front = cursorRadius * (1 + 0.38 * amount)
  const tail = cursorRadius * (1 + 1.05 * amount)
  const height = cursorRadius / (1 + 0.43 * amount)
  const shoulder = 1.8 * amount
  const frontCurve = (front - shoulder) * circleTangent
  const tailCurve = (tail + shoulder) * circleTangent
  const frontControlHeight = height * circleTangent
  const tailControlHeight = height * (circleTangent - 0.27 * amount)

  return [
    `M ${front} 0`,
    `C ${front} ${frontControlHeight} ${shoulder + frontCurve} ${height} ${shoulder} ${height}`,
    `C ${shoulder - tailCurve} ${height} ${-tail} ${tailControlHeight} ${-tail} 0`,
    `C ${-tail} ${-tailControlHeight} ${shoulder - tailCurve} ${-height} ${shoulder} ${-height}`,
    `C ${shoulder + frontCurve} ${-height} ${front} ${-frontControlHeight} ${front} 0 Z`,
  ].join(' ')
}
