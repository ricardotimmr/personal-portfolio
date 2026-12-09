import { useEffect, useRef, useSyncExternalStore } from 'react'

// Match the existing display rule in ProjectDetailPage.css, including 1100px.
const compactViewport = typeof window === 'undefined' ? null : window.matchMedia('(max-width: 1100px)')
const getDesktopMinimap = () => compactViewport?.matches === false
const getServerMinimap = () => false

function subscribeToViewport(onChange: () => void) {
  compactViewport?.addEventListener('change', onChange)
  return () => compactViewport?.removeEventListener('change', onChange)
}

export function useProjectDetailMinimap(projectKey: string | undefined, isFrozen = false) {
  const isDesktopMinimap = useSyncExternalStore(subscribeToViewport, getDesktopMinimap, getServerMinimap)
  const showMinimap = isDesktopMinimap && Boolean(projectKey)
  const mainContentRef = useRef<HTMLDivElement | null>(null)
  const minimapRef = useRef<HTMLElement | null>(null)
  const minimapFrameRef = useRef<HTMLDivElement | null>(null)
  const minimapHostRef = useRef<HTMLDivElement | null>(null)
  const minimapViewportRef = useRef<HTMLSpanElement | null>(null)
  const heroRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!showMinimap) {
      return
    }

    const source = mainContentRef.current
    const minimap = minimapRef.current
    const minimapFrame = minimapFrameRef.current
    const minimapHost = minimapHostRef.current
    const viewportMarker = minimapViewportRef.current
    const hero = heroRef.current

    if (!source || !minimap || !minimapFrame || !minimapHost || !viewportMarker || !hero) {
      return
    }

    // During page transitions we keep the existing minimap snapshot static.
    // This prevents outgoing-layer minimap jitter when users continue to scroll.
    if (isFrozen) {
      return
    }

    let rafId: number | null = null

    const clone = source.cloneNode(true) as HTMLElement
    clone.classList.add('project-scroll-minimap__clone')
    clone.setAttribute('aria-hidden', 'true')
    clone.inert = true

    const livePreview = source.querySelector<HTMLElement>('[data-minimap-static]')
    const copiedPreview = clone.querySelector<HTMLElement>('[data-minimap-static]')
    const staticPreview = copiedPreview ? document.createElement('div') : null
    if (copiedPreview && staticPreview) {
      staticPreview.className = copiedPreview.className
      staticPreview.classList.add('project-scroll-minimap__static')
      staticPreview.textContent = copiedPreview.dataset.minimapStatic ?? ''
      copiedPreview.replaceWith(staticPreview)
    }

    // The page-transition text reveal uses transient inline opacity/blur/transform styles.
    // If we snapshot those into the minimap clone, text can appear artificially lighter
    // until the next clone refresh. Strip only those transient properties.
    clone.querySelectorAll<HTMLElement>('[style]').forEach((element) => {
      element.style.removeProperty('opacity')
      element.style.removeProperty('filter')
      element.style.removeProperty('transform')
      element.style.removeProperty('will-change')
      if ((element.getAttribute('style') ?? '').trim().length === 0) {
        element.removeAttribute('style')
      }
    })

    minimapHost.innerHTML = ''
    minimapHost.append(clone)

    const updateGeometry = () => {
      const hostWidth = minimapHost.clientWidth
      const hostHeight = minimapHost.clientHeight
      const sourceWidth = Math.max(1, source.clientWidth)
      const sourceHeight = Math.max(1, source.scrollHeight)

      const scaleX = hostWidth / sourceWidth
      const scaleY = hostHeight / sourceHeight

      clone.style.width = `${sourceWidth}px`
      clone.style.top = '0'
      clone.style.transform = `scale(${scaleX}, ${scaleY})`
    }

    const updateViewportMarker = () => {
      const documentHeight = Math.max(1, document.documentElement.scrollHeight)
      const viewportHeight = window.innerHeight
      const maxScroll = Math.max(1, documentHeight - viewportHeight)
      const scrollProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll))
      const hostHeight = minimapHost.clientHeight

      const viewportHeightScaled = (viewportHeight / documentHeight) * hostHeight
      const markerHeight = Math.max(16, Math.min(hostHeight, viewportHeightScaled))
      const markerRange = Math.max(0, hostHeight - markerHeight)
      const markerTop = markerRange * scrollProgress

      viewportMarker.style.height = `${markerHeight.toFixed(3)}px`
      viewportMarker.style.transform = `translate3d(0, ${markerTop.toFixed(3)}px, 0)`
    }

    const updateMinimapPosition = () => {
      const heroTopDoc = hero.getBoundingClientRect().top + window.scrollY
      const minTop = 12
      const baseTop = Math.max(minTop, heroTopDoc)
      const minimapHeight = minimapFrame.clientHeight
      const lastVisual = source.querySelector(
        '.project-detail-visual-stack:last-of-type .project-detail-visual:last-child',
      ) as HTMLElement | null

      if (!lastVisual) {
        minimap.style.top = `${baseTop.toFixed(3)}px`
        return
      }

      const lastVisualBottomDoc = lastVisual.getBoundingClientRect().bottom + window.scrollY
      const maxTop = lastVisualBottomDoc - window.scrollY - minimapHeight
      const clampedTop = Math.max(minTop, Math.min(baseTop, maxTop))
      minimap.style.top = `${clampedTop.toFixed(3)}px`
    }

    const updateAll = () => {
      rafId = null
      updateGeometry()
      updateMinimapPosition()
      updateViewportMarker()
    }

    const requestUpdate = () => {
      if (rafId !== null) {
        return
      }

      rafId = window.requestAnimationFrame(updateAll)
    }

    const updatePreviewHeight = () => {
      if (livePreview && staticPreview) staticPreview.style.height = `${livePreview.offsetHeight}px`
    }

    const resizeObserver = new ResizeObserver(() => {
      updatePreviewHeight()
      requestUpdate()
    })
    resizeObserver.observe(source)
    if (livePreview) resizeObserver.observe(livePreview)

    updatePreviewHeight()
    window.addEventListener('scroll', requestUpdate, { passive: true })
    window.addEventListener('resize', requestUpdate)
    requestUpdate()

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('scroll', requestUpdate)
      window.removeEventListener('resize', requestUpdate)
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [isFrozen, projectKey, showMinimap])

  return {
    showMinimap,
    mainContentRef,
    minimapRef,
    minimapFrameRef,
    minimapHostRef,
    minimapViewportRef,
    heroRef,
  }
}
