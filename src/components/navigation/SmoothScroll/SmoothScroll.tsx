import { useEffect, useRef } from 'react'
import { createPath, useLocation, useNavigationType } from 'react-router-dom'
import {
  PAGE_SCROLL_INERTIAL_LERP,
  PAGE_SCROLL_MAX_WHEEL_DELTA,
  PAGE_SCROLL_WHEEL_DRAG_FACTOR,
} from './scrollPhysics'
import { normalizeWheelDeltaToPixels } from './normalizeWheelDelta'

type SmoothScrollProps = {
  deferRouteSync?: boolean
}

function getScrollAnchor(hash: string) {
  if (!hash) return null

  try {
    const element = document.getElementById(decodeURIComponent(hash.slice(1)))
    return element?.hasAttribute('data-scroll-anchor') ? element : null
  } catch {
    return null
  }
}

function SmoothScroll({ deferRouteSync = false }: SmoothScrollProps) {
  const frameIdRef = useRef<number | null>(null)
  const currentYRef = useRef(0)
  const targetYRef = useRef(0)
  const deferRouteSyncRef = useRef(deferRouteSync)
  const positionsRef = useRef<Map<string, number>>(new Map())
  const activeLocationRef = useRef<{ key: string; url: string } | null>(null)
  const location = useLocation()
  const navigationType = useNavigationType()
  const positionKey = `${location.key}:${createPath(location)}`

  useEffect(() => {
    deferRouteSyncRef.current = deferRouteSync
  }, [deferRouteSync])

  useEffect(() => {
    currentYRef.current = window.scrollY
    targetYRef.current = window.scrollY

    const getMaxScrollY = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

    const clampTarget = () => {
      const maxScrollY = getMaxScrollY()
      if (targetYRef.current < 0) {
        targetYRef.current = 0
      }
      if (targetYRef.current > maxScrollY) {
        targetYRef.current = maxScrollY
      }
    }

    const runAnimation = () => {
      clampTarget()
      const distance = targetYRef.current - currentYRef.current

      if (Math.abs(distance) <= 0.2) {
        currentYRef.current = targetYRef.current
        window.scrollTo(0, currentYRef.current)
        frameIdRef.current = null
        return
      }

      currentYRef.current += distance * PAGE_SCROLL_INERTIAL_LERP
      window.scrollTo(0, currentYRef.current)
      frameIdRef.current = window.requestAnimationFrame(runAnimation)
    }

    const startAnimation = () => {
      if (frameIdRef.current !== null) {
        return
      }

      frameIdRef.current = window.requestAnimationFrame(runAnimation)
    }

    const onWheel = (event: WheelEvent) => {
      if (deferRouteSyncRef.current) {
        return
      }

      if (event.defaultPrevented || (event as WheelEvent & { __galleryWheelHandled?: boolean }).__galleryWheelHandled) {
        return
      }

      const target = event.target as HTMLElement | null
      const inGallery = target?.closest?.('[data-gallery-scroll]') !== null
      const normalizedDeltaX = normalizeWheelDeltaToPixels(event.deltaX, event.deltaMode, window.innerWidth)
      const normalizedDeltaY = normalizeWheelDeltaToPixels(event.deltaY, event.deltaMode, window.innerHeight)
      const isHorizontalIntent =
        Math.abs(normalizedDeltaX) > Math.abs(normalizedDeltaY) * 1.1 && Math.abs(normalizedDeltaX) > 0.5

      if (event.ctrlKey || (inGallery && isHorizontalIntent)) {
        return
      }

      const verticalDelta = normalizedDeltaY
      if (Math.abs(verticalDelta) < 0.1) {
        return
      }

      event.preventDefault()

      const clampedDelta = Math.max(
        -PAGE_SCROLL_MAX_WHEEL_DELTA,
        Math.min(PAGE_SCROLL_MAX_WHEEL_DELTA, verticalDelta),
      )

      targetYRef.current += clampedDelta * PAGE_SCROLL_WHEEL_DRAG_FACTOR
      clampTarget()
      startAnimation()
    }

    const onScroll = () => {
      if (deferRouteSyncRef.current) return

      const scrolledY = window.scrollY

      if (frameIdRef.current === null) {
        currentYRef.current = scrolledY
        targetYRef.current = scrolledY
      }

      const activeLocation = activeLocationRef.current
      if (activeLocation?.url === window.location.href) {
        positionsRef.current.set(activeLocation.key, scrolledY)
      }
    }

    const onResize = () => {
      clampTarget()
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)

    return () => {
      if (frameIdRef.current !== null) {
        window.cancelAnimationFrame(frameIdRef.current)
        frameIdRef.current = null
      }
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  useEffect(() => {
    if (!deferRouteSync) {
      return
    }

    if (frameIdRef.current !== null) {
      window.cancelAnimationFrame(frameIdRef.current)
      frameIdRef.current = null
    }

    const y = window.scrollY
    currentYRef.current = y
    targetYRef.current = y
  }, [deferRouteSync])

  useEffect(() => {
    if (deferRouteSync) {
      return
    }

    if (frameIdRef.current !== null) {
      window.cancelAnimationFrame(frameIdRef.current)
      frameIdRef.current = null
    }

    const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    const clampY = (value: number) => Math.min(maxScrollY, Math.max(0, value))
    const restoredY = navigationType === 'POP' ? positionsRef.current.get(positionKey) : undefined
    const anchor = getScrollAnchor(location.hash)

    if (anchor) {
      anchor.scrollIntoView({ block: 'start' })
      anchor.focus({ preventScroll: true })
    } else if (restoredY !== undefined) {
      window.scrollTo(0, clampY(restoredY))
    } else {
      window.scrollTo(0, navigationType === 'POP' ? clampY(window.scrollY) : 0)
    }

    currentYRef.current = window.scrollY
    targetYRef.current = window.scrollY
    activeLocationRef.current = { key: positionKey, url: window.location.href }
    positionsRef.current.set(positionKey, window.scrollY)
  }, [deferRouteSync, location.hash, navigationType, positionKey])

  return null
}

export default SmoothScroll
