import { useEffect, useRef } from 'react'
import './CursorTrail.css'

function CursorTrail() {
  const trailRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const trail = trailRef.current
    if (!trail) {
      return
    }

    let rafId: number | null = null
    let isVisible = false
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0

    const cursorSize = 12
    const radius = cursorSize / 2
    const settleDistance = 0.1

    const render = () => {
      rafId = null
      currentX += (targetX - currentX) * 0.2
      currentY += (targetY - currentY) * 0.2

      const hasSettled = Math.hypot(targetX - currentX, targetY - currentY) <= settleDistance
      if (hasSettled) {
        currentX = targetX
        currentY = targetY
      }

      trail.style.transform = `translate3d(${currentX - radius}px, ${currentY - radius}px, 0)`
      trail.style.opacity = isVisible ? '1' : '0'

      if (!hasSettled) scheduleRender()
    }

    const scheduleRender = () => {
      rafId ??= window.requestAnimationFrame(render)
    }

    const onMouseMove = (event: MouseEvent) => {
      targetX = event.clientX
      targetY = event.clientY

      if (!isVisible) {
        currentX = targetX
        currentY = targetY
      }

      isVisible = true
      scheduleRender()
    }

    const onMouseLeave = () => {
      if (!isVisible) return

      isVisible = false
      scheduleRender()
    }

    window.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseleave', onMouseLeave)

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseleave', onMouseLeave)
    }
  }, [])

  return <div ref={trailRef} className="cursor-trail" aria-hidden="true" />
}

export default CursorTrail
