import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import SiteFooter from '../components/layout/SiteFooter/SiteFooter'
import WorkProjectCard from '../components/sections/WorkGallery/WorkProjectCard'
import WorkProjectPanelContent from '../components/sections/WorkGallery/WorkProjectPanelContent'
import {
  useWorkProjectPanelState,
} from '../components/sections/WorkGallery/useWorkProjectPanelState'
import { PROJECTS } from '../data/projects'
import './WorkPage.css'

const projects = [...PROJECTS].reverse()

const workCardAlignmentTargetViewportRatio = 0.5
const workCardNavigationAlignmentThresholdPx = 6
const workCardScrollAnimationMinDurationMs = 360
const workCardScrollAnimationMaxDurationMs = 760
const workCardScrollAnimationDistanceForMaxDurationPx = 520

type WorkPageProps = {
  isPageTransitioning?: boolean
}

function WorkPage({ isPageTransitioning = false }: WorkPageProps) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const [navigationLockedProjectIndex, setNavigationLockedProjectIndex] = useState<number | null>(null)
  const shouldFreezePanelState = isPageTransitioning || navigationLockedProjectIndex !== null
  const { activeProjectIndex, isPanelFadedOut, panelTransition, scheduleScrollLinkedUpdate } =
    useWorkProjectPanelState(sectionRef, projects.length, shouldFreezePanelState)
  const cardFocusScrollRafRef = useRef<number | null>(null)

  const resolvedActiveProjectIndex = navigationLockedProjectIndex ?? activeProjectIndex
  const activeProject = projects[resolvedActiveProjectIndex] ?? null
  const activePanelTransition = shouldFreezePanelState ? null : panelTransition
  const panelIsFadedOut = shouldFreezePanelState ? false : isPanelFadedOut
  const outgoingProject = activePanelTransition ? projects[activePanelTransition.fromIndex] ?? null : null
  const incomingProject = activePanelTransition ? projects[activePanelTransition.toIndex] ?? null : null
  const outgoingTranslatePercent = activePanelTransition
    ? activePanelTransition.direction === 1
      ? -activePanelTransition.progress * 100
      : activePanelTransition.progress * 100
    : 0
  const incomingTranslatePercent = activePanelTransition
    ? activePanelTransition.direction === 1
      ? (1 - activePanelTransition.progress) * 100
      : -(1 - activePanelTransition.progress) * 100
    : 0

  const focusProjectCardIntoViewportAlignment = useCallback((cardElement: HTMLElement) => {
    const cardRect = cardElement.getBoundingClientRect()
    const cardCenterY = cardRect.top + cardRect.height * 0.5
    const targetCenterY = window.innerHeight * workCardAlignmentTargetViewportRatio
    const centerDelta = cardCenterY - targetCenterY

    if (Math.abs(centerDelta) <= workCardNavigationAlignmentThresholdPx) {
      return
    }

    const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    const nextScrollY = Math.max(0, Math.min(maxScrollY, window.scrollY + centerDelta))
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      window.scrollTo({ top: nextScrollY })
      return
    }

    if (cardFocusScrollRafRef.current !== null) {
      window.cancelAnimationFrame(cardFocusScrollRafRef.current)
      cardFocusScrollRafRef.current = null
    }

    const startScrollY = window.scrollY
    const travel = nextScrollY - startScrollY
    if (Math.abs(travel) <= 0.5) {
      window.scrollTo({ top: nextScrollY })
      return
    }

    const distanceFactor = Math.min(
      1,
      Math.abs(travel) / workCardScrollAnimationDistanceForMaxDurationPx,
    )
    const durationMs =
      workCardScrollAnimationMinDurationMs +
      (workCardScrollAnimationMaxDurationMs - workCardScrollAnimationMinDurationMs) * distanceFactor
    const startTime = performance.now()
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

    const animate = (timestamp: number) => {
      const elapsed = timestamp - startTime
      const progress = Math.min(1, elapsed / durationMs)
      const easedProgress = easeInOutCubic(progress)
      window.scrollTo({ top: startScrollY + travel * easedProgress })

      if (progress >= 1) {
        cardFocusScrollRafRef.current = null
        return
      }

      cardFocusScrollRafRef.current = window.requestAnimationFrame(animate)
    }

    cardFocusScrollRafRef.current = window.requestAnimationFrame(animate)
  }, [])

  const isProjectCardAlignedForNavigation = useCallback((cardElement: HTMLElement) => {
    const cardRect = cardElement.getBoundingClientRect()
    const cardCenterY = cardRect.top + cardRect.height * 0.5
    const targetCenterY = window.innerHeight * workCardAlignmentTargetViewportRatio
    return Math.abs(cardCenterY - targetCenterY) <= workCardNavigationAlignmentThresholdPx
  }, [])

  const handleProjectCardClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, projectIndex: number) => {
      if (event.defaultPrevented) {
        return
      }

      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return
      }

      // Keep keyboard-triggered link activation immediate.
      if (event.detail === 0) {
        setNavigationLockedProjectIndex(projectIndex)
        return
      }

      const clickedCard = event.currentTarget
      if (isProjectCardAlignedForNavigation(clickedCard)) {
        setNavigationLockedProjectIndex(projectIndex)
        return
      }

      event.preventDefault()
      focusProjectCardIntoViewportAlignment(clickedCard)
    },
    [focusProjectCardIntoViewportAlignment, isProjectCardAlignedForNavigation],
  )

  useEffect(
    () => () => {
      if (cardFocusScrollRafRef.current !== null) {
        window.cancelAnimationFrame(cardFocusScrollRafRef.current)
      }
    },
    [],
  )

  return (
    <main className="work-page">
      <section ref={sectionRef} className="work-section work-section--gallery">
        <div className="work-gallery-layout">
          <div className="work-gallery">
            {projects.map((project, index) => (
              <WorkProjectCard
                key={project.id}
                project={project}
                onImageLoad={() => scheduleScrollLinkedUpdate(true)}
                onProjectClick={(event) => handleProjectCardClick(event, index)}
              />
            ))}
          </div>
          <aside className="work-project-panel" aria-hidden="true" />
        </div>

        {activeProject ? (
          <aside
            className={`work-project-panel-fixed ${panelIsFadedOut ? 'is-faded-out' : ''}`}
            aria-live="polite"
          >
            <div className="work-project-panel-fixed__viewport">
              <div className="work-project-panel-fixed__sizer" aria-hidden="true">
                {projects.map((project) => (
                  <WorkProjectPanelContent key={project.id} project={project} />
                ))}
              </div>

              {activePanelTransition && outgoingProject && incomingProject ? (
                <>
                  <div
                    className="work-project-panel-fixed__layer"
                    style={{ transform: `translate3d(0, ${outgoingTranslatePercent}%, 0)` }}
                  >
                    <WorkProjectPanelContent project={outgoingProject} />
                  </div>
                  <div
                    className="work-project-panel-fixed__layer"
                    style={{ transform: `translate3d(0, ${incomingTranslatePercent}%, 0)` }}
                  >
                    <WorkProjectPanelContent project={incomingProject} />
                  </div>
                </>
              ) : (
                <div className="work-project-panel-fixed__layer">
                  <WorkProjectPanelContent project={activeProject} />
                </div>
              )}
            </div>
          </aside>
        ) : null}
      </section>
      <SiteFooter />
    </main>
  )
}

export default WorkPage
