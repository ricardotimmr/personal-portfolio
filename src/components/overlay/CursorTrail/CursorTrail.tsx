import { useEffect, useRef } from 'react'
import {
  buildCursorBlobPath,
  cursorRadius,
  deformationStartSpeed,
  getCursorFollowWeight,
  getTargetDeformation,
  referenceFrameMs,
  stepCursorSpring,
  turnCursorToward,
} from './cursorBlobMotion'
import './CursorTrail.css'

const pointerSampleMinMs = 4
const pointerSampleMaxMs = 48
const pointerVelocitySmoothingMs = 18
const pointerVelocityDecayMs = 32
const maxPointerSpeed = 2800
const turnSmoothingMs = 28
const settleDistance = 0.1
const settleStretch = 0.012
const settleSpringVelocity = 0.2

function CursorTrail() {
  const trailRef = useRef<HTMLDivElement | null>(null)
  const blobRef = useRef<SVGGElement | null>(null)
  const pathRef = useRef<SVGPathElement | null>(null)

  useEffect(() => {
    const trail = trailRef.current
    const blob = blobRef.current
    const path = pathRef.current
    if (!trail || !blob || !path || !CSS.supports('mix-blend-mode', 'difference')) {
      return
    }

    const pointerMotion = window.matchMedia(
      '(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)',
    )
    let rafId: number | null = null
    let lastFrameTime: number | null = null
    let lastPointerTime: number | null = null
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let pointerVelocityX = 0
    let pointerVelocityY = 0
    let angle = 0
    let spring = { stretch: 0, velocity: 0 }

    const render = (now: number) => {
      rafId = null
      if (lastPointerTime === null) return

      const elapsedMs = lastFrameTime === null
        ? referenceFrameMs
        : Math.min(34, Math.max(0, now - lastFrameTime))
      lastFrameTime = now

      const followWeight = getCursorFollowWeight(elapsedMs)
      currentX += (targetX - currentX) * followWeight
      currentY += (targetY - currentY) * followWeight
      const positionSettled = Math.hypot(targetX - currentX, targetY - currentY) <= settleDistance
      if (positionSettled) {
        currentX = targetX
        currentY = targetY
      }

      const pointerAge = Math.max(0, now - lastPointerTime)
      const speed = Math.hypot(pointerVelocityX, pointerVelocityY) * Math.exp(-pointerAge / pointerVelocityDecayMs)
      const targetStretch = getTargetDeformation(speed)
      if (speed > deformationStartSpeed) {
        const heading = Math.atan2(pointerVelocityY, pointerVelocityX)
        const turnWeight = spring.stretch < settleStretch ? 1 : 1 - Math.exp(-elapsedMs / turnSmoothingMs)
        angle = turnCursorToward(angle, heading, turnWeight)
      }

      spring = stepCursorSpring(spring.stretch, spring.velocity, targetStretch, elapsedMs)
      const shapeSettled = targetStretch === 0 && spring.stretch < settleStretch
        && Math.abs(spring.velocity) < settleSpringVelocity
      trail.style.transform = `translate3d(${currentX - cursorRadius}px, ${currentY - cursorRadius}px, 0)`
      if (trail.style.opacity !== '1') trail.style.opacity = '1'
      trail.classList.toggle('is-deformed', !shapeSettled)

      if (shapeSettled) {
        spring = { stretch: 0, velocity: 0 }
      } else {
        path.setAttribute('d', buildCursorBlobPath(spring.stretch))
        blob.setAttribute('transform', `rotate(${angle * 180 / Math.PI})`)
      }

      if (positionSettled && shapeSettled) {
        lastFrameTime = null
      } else {
        scheduleRender()
      }
    }

    const scheduleRender = () => {
      rafId ??= window.requestAnimationFrame(render)
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !pointerMotion.matches || document.hidden) return

      const now = performance.now()
      if (lastPointerTime === null) {
        currentX = event.clientX
        currentY = event.clientY
      } else {
        const deltaX = event.clientX - targetX
        const deltaY = event.clientY - targetY
        if (deltaX === 0 && deltaY === 0) return

        const elapsedMs = now - lastPointerTime
        const sampleMs = Math.min(pointerSampleMaxMs, Math.max(pointerSampleMinMs, elapsedMs))
        const distance = Math.hypot(deltaX, deltaY)
        const speedScale = Math.min(1000 / sampleMs, maxPointerSpeed / distance)
        const weight = 1 - Math.exp(-sampleMs / pointerVelocitySmoothingMs)
        const previousWeight = elapsedMs > pointerSampleMaxMs ? 0 : 1 - weight
        pointerVelocityX = pointerVelocityX * previousWeight + deltaX * speedScale * weight
        pointerVelocityY = pointerVelocityY * previousWeight + deltaY * speedScale * weight
      }

      targetX = event.clientX
      targetY = event.clientY
      lastPointerTime = now
      scheduleRender()
    }

    const hide = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      rafId = null
      lastFrameTime = null
      lastPointerTime = null
      pointerVelocityX = 0
      pointerVelocityY = 0
      angle = 0
      spring = { stretch: 0, velocity: 0 }
      trail.classList.remove('is-deformed')
      trail.style.opacity = '0'
    }

    const onMotionPreferenceChange = () => {
      if (!pointerMotion.matches) hide()
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('blur', hide)
    document.addEventListener('mouseleave', hide)
    document.addEventListener('visibilitychange', hide)
    pointerMotion.addEventListener('change', onMotionPreferenceChange)

    return () => {
      hide()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('blur', hide)
      document.removeEventListener('mouseleave', hide)
      document.removeEventListener('visibilitychange', hide)
      pointerMotion.removeEventListener('change', onMotionPreferenceChange)
    }
  }, [])

  return (
    <div ref={trailRef} className="cursor-trail" aria-hidden="true">
      <svg className="cursor-trail__shape" viewBox="-6 -6 12 12" focusable="false">
        <circle className="cursor-trail__circle" r={cursorRadius} />
        <g ref={blobRef} className="cursor-trail__blob">
          <path ref={pathRef} />
        </g>
      </svg>
    </div>
  )
}

export default CursorTrail
