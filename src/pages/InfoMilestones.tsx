import { ArrowUpRight } from 'lucide-react'
import { useId, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { buildRiverPath, getRiverCarPose, getRiverProgress, getStationReveal, stepRiverCar, type RiverPoint } from './infoRiverReveal'
import './InfoMilestones.css'

type RiverStation = {
  id: string
  year: string
  title: string
  detail: string
  projectSlug?: string
  desktopBranch: number
  mobileBranch: number
}

const RIVER_STATIONS: RiverStation[] = [
  {
    id: 'top-it-recruiting',
    year: '11/2019',
    title: 'top itservices AG - Recruiting & Services',
    detail:
      'Working student role focused on sourcing, first interviews, candidate profiling and recruiting process support.',
    desktopBranch: 0.24,
    mobileBranch: 0.46,
  },
  {
    id: 'top-it-sales',
    year: '07/2020',
    title: 'top itservices AG - Sales & Business Development',
    detail:
      'Sales support phase with lead research, CRM data maintenance, campaign preparation and customer outreach workflows.',
    desktopBranch: 0.35,
    mobileBranch: 0.24,
  },
  {
    id: 'bachelor-start',
    year: '10/2022',
    title: 'B.Sc. Medieninformatik (TH Koeln)',
    detail:
      'Bachelor studies started with focus on UX/UI design, frontend development and practical product-oriented implementation.',
    desktopBranch: 0.42,
    mobileBranch: 0.36,
  },
  {
    id: 'shrinkify',
    projectSlug: 'shrinkify-entwicklungsprojekt',
    year: '10/2024 - 03/2025',
    title: 'Shrinkify (TH Koeln Entwicklungsprojekt)',
    detail:
      'Team project building a CMS-oriented image optimization app with admin/upload flow and modular interface architecture.',
    desktopBranch: 0.10,
    mobileBranch: 0.67,
  },
  {
    id: 'varia',
    projectSlug: 'varia-praxisprojekt',
    year: '04/2025 - 09/2025',
    title: 'Varia Praxisprojekt (TH Koeln)',
    detail:
      'Practical project for interactive, CI-consistent product modules with strong UX/UI and reusable frontend patterns.',
    desktopBranch: 0.13,
    mobileBranch: 0.31,
  },
  {
    id: 'ferchau',
    year: '11/2025 - 06/2026',
    title: 'FERCHAU - Compliance & Legal',
    detail:
      'Working student role supporting compliance operations and privacy/data-protection topics across company processes.',
    desktopBranch: 0.40,
    mobileBranch: 0.38,
  },
  {
    id: 'uiux-frontend',
    year: 'Ongoing',
    title: 'UI/UX + Frontend Development Track',
    detail:
      'Building and documenting product-focused interfaces in real projects, with practical coding work visible on GitHub.',
    desktopBranch: 0.31,
    mobileBranch: 0.64,
  },
  {
    id: 'ferchau-portal-management',
    year: '06/2026 - Now',
    title: 'FERCHAU - Junior Consultant Portal Management',
    detail:
      'Consulting role focused on FEM portal concepts, development support, daily operations, testing, documentation and data-driven stakeholder decisions.',
    desktopBranch: 0.19,
    mobileBranch: 0.39,
  },
]

const READING_HEIGHT = 0.55
const PATH_INSET = 8
const PATH_SAMPLE_SPACING = 10

function InfoMilestones({ isPageTransitioning }: { isPageTransitioning: boolean }) {
  const titleId = useId()
  const trackRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const carRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const track = trackRef.current
    const svg = svgRef.current
    const car = carRef.current
    if (!track || !svg || !car) return

    const paths = Array.from(svg.querySelectorAll('path'))
    const route = paths[0]
    const rows = Array.from(track.querySelectorAll<HTMLElement>('.info-river-station'))
    const anchors = Array.from(track.querySelectorAll<HTMLElement>('.info-river-station__anchor'))
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const supportsMask = CSS.supports('mask-image', 'linear-gradient(transparent, black)')
      || CSS.supports('-webkit-mask-image', 'linear-gradient(transparent, black)')
    const supportsProgress = supportsMask && typeof route.getTotalLength === 'function'
      && typeof route.getPointAtLength === 'function'

    let stations: { y: number; height: number; opacity: string; highlight: string }[] = []
    let pathSamples: RiverPoint[] = []
    let pathY: number[] = []
    let pathLength = 0
    let firstStationProgress = 0
    let lastStationProgress = 1
    let trackTop = 0
    let viewportHeight = 1
    let drawnY: number | null = null
    let carProgress: number | null = null
    let targetCarProgress = 0
    let previousCarFrame: number | null = null
    let frameId: number | null = null
    let layoutDirty = true

    const measure = () => {
      const width = track.clientWidth
      const height = track.clientHeight
      if (width === 0 || height === 0 || anchors.length === 0) return

      // Layout offsets share the track's coordinate space, including during page transitions.
      const points = anchors.map((anchor) => ({ x: anchor.offsetLeft, y: anchor.offsetTop }))
      const first = points[0]
      const last = points[points.length - 1]
      const d = buildRiverPath([
        { x: first.x, y: PATH_INSET },
        ...points,
        { x: last.x, y: height - PATH_INSET },
      ])
      stations = points.map(({ y }, index) => ({ y, height: rows[index].offsetHeight, opacity: '', highlight: '' }))
      trackTop = track.getBoundingClientRect().top + window.scrollY
      viewportHeight = window.innerHeight
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
      svg.style.setProperty('--river-viewport-height', `${viewportHeight}px`)
      paths.forEach((path) => path.setAttribute('d', d))

      if (isPageTransitioning || !supportsProgress || reducedMotion.matches) {
        pathY = []
        return
      }

      pathLength = route.getTotalLength()
      if (!Number.isFinite(pathLength) || pathLength <= 0) {
        pathY = []
        return
      }
      const samples = Math.ceil(pathLength / PATH_SAMPLE_SPACING)
      pathSamples = Array.from(
        { length: samples + 1 },
        (_, index) => route.getPointAtLength(pathLength * index / samples),
      )
      pathY = pathSamples.map(({ y }) => y)
      firstStationProgress = getRiverProgress(pathY, first.y)
      lastStationProgress = getRiverProgress(pathY, last.y)
    }

    const getReadingY = () => Math.min(
      pathY[pathY.length - 1] + viewportHeight,
      Math.max(pathY[0] - viewportHeight, window.scrollY + viewportHeight * READING_HEIGHT - trackTop),
    )

    const drawRoad = (readingY: number) => {
      drawnY = readingY
      const progress = getRiverProgress(pathY, readingY)
      targetCarProgress = Math.max(firstStationProgress, Math.min(lastStationProgress, progress))
      svg.style.setProperty('--river-offset', (1 - progress).toFixed(5))
      svg.style.setProperty('--river-mask-top', `${readingY - viewportHeight * READING_HEIGHT}px`)

      stations.forEach((station, index) => {
        const row = rows[index]
        const { opacity, highlight } = getStationReveal(station.y - readingY, station.height, viewportHeight)
        const opacityValue = opacity.toFixed(3)
        const highlightValue = `${(highlight * 100).toFixed(1)}%`
        if (station.opacity !== opacityValue) {
          station.opacity = opacityValue
          row.style.setProperty('--river-station-opacity', opacityValue)
          row.classList.toggle('is-outside-reveal', Number(opacityValue) < 0.02)
        }
        if (station.highlight !== highlightValue) {
          station.highlight = highlightValue
          row.style.setProperty('--river-station-highlight', highlightValue)
        }
      })
    }

    const update = (now: number) => {
      frameId = null
      if (layoutDirty) {
        layoutDirty = false
        measure()
        drawnY = null
        carProgress = null
        previousCarFrame = null
      }

      if (pathY.length < 2 || reducedMotion.matches) {
        track.classList.remove('has-scroll-reveal')
        svg.style.setProperty('--river-offset', '0')
        return
      }

      if (drawnY === null) track.classList.add('has-scroll-reveal')
      const readingY = getReadingY()
      const readingMoved = drawnY !== readingY
      if (readingMoved) drawRoad(readingY)

      const elapsedMs = previousCarFrame === null ? 1000 / 60 : Math.min(50, Math.max(0, now - previousCarFrame))
      const previousProgress = carProgress
      const jump = previousProgress === null || Math.abs(targetCarProgress - previousProgress) * pathLength > viewportHeight
      carProgress = jump ? targetCarProgress : stepRiverCar(previousProgress, targetCarProgress, elapsedMs, pathLength)

      if (readingMoved || previousProgress !== carProgress) {
        const { x, y, angle } = getRiverCarPose(pathSamples, carProgress, pathLength)
        if (previousProgress !== carProgress) {
          car.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${angle.toFixed(2)}deg)`
        }

        const screenPosition = READING_HEIGHT + (y - readingY) / viewportHeight
        const opacity = Math.min((screenPosition - 0.07) / 0.28, (0.94 - screenPosition) / 0.32)
        const opacityValue = Math.max(0, Math.min(1, opacity)).toFixed(3)
        if (car.style.opacity !== opacityValue) car.style.opacity = opacityValue
      }

      const isDriving = carProgress !== targetCarProgress
      previousCarFrame = isDriving ? now : null
      if (isDriving) requestUpdate()
    }

    const requestUpdate = () => {
      frameId ??= window.requestAnimationFrame(update)
    }

    const onLayoutChange = () => {
      layoutDirty = true
      requestUpdate()
    }

    const onScroll = () => {
      if (!reducedMotion.matches && pathY.length > 1 && getReadingY() !== drawnY) requestUpdate()
    }

    update(performance.now())
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(onLayoutChange)
    observer?.observe(track)
    rows.forEach((row) => observer?.observe(row))
    window.addEventListener('resize', onLayoutChange)
    document.fonts?.addEventListener('loadingdone', onLayoutChange)
    if (!isPageTransitioning && supportsProgress) {
      window.addEventListener('scroll', onScroll, { passive: true })
      reducedMotion.addEventListener('change', onLayoutChange)
    }

    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
      observer?.disconnect()
      window.removeEventListener('resize', onLayoutChange)
      document.fonts?.removeEventListener('loadingdone', onLayoutChange)
      window.removeEventListener('scroll', onScroll)
      reducedMotion.removeEventListener('change', onLayoutChange)
      track.classList.remove('has-scroll-reveal')
    }
  }, [isPageTransitioning])

  return (
    <section className="info-section info-section--river" aria-labelledby={titleId}>
      <header className="info-river-header">
        <h2 className="info-river-header__title" id={titleId}>[MILESTONES]</h2>
      </header>

      <div className="info-river-track" ref={trackRef}>
        <svg className="info-river-track__svg" ref={svgRef} aria-hidden="true" focusable="false">
          <path className="info-river-path info-river-path--outer" />
          <path className="info-river-path info-river-path--progress" pathLength={1} />
          <path className="info-river-path info-river-path--inner" />
          <path className="info-river-path info-river-path--middle" />
        </svg>

        <div className="info-river-car" ref={carRef} aria-hidden="true">
          <svg width="20" height="28" viewBox="-10 -14 20 28" focusable="false">
            <path fill="#202124" d="M-7-8h2.5v5H-7zm11.5 0H7v5H4.5zM-7 4h2.5v5H-7zm11.5 0H7v5H4.5z" />
            <path
              className="info-river-car__body"
              d="M-3.5-11.5h7q2 0 2.3 2.6l.6 15.5q0 4.9-3.4 5.2h-6q-3.4-.3-3.4-5.2L-5.8-9q.3-2.5 2.3-2.5Z"
            />
            <path fill="#2b3036" d="M-3.8-7q3.8-1 7.6 0l-.4 2h-6.8zm.1 8.6h7.4l.8 3.2q-4.5 1.4-9 0z" />
            <path fill="#fff3e0" d="M-4.9 8.2l2.2.3v1.4l-1.6-.2zm9.8 0l-2.2.3v1.4l1.6-.2z" />
            <path stroke="#782735" strokeWidth="1.25" strokeLinecap="round" d="M-4-9.6h1.3m5.4 0H4" />
          </svg>
        </div>

        <ol className="info-river-stations" role="list">
          {RIVER_STATIONS.map((station) => (
            <li
              className="info-river-station"
              key={station.id}
              style={{
                '--river-desktop-branch': station.desktopBranch,
                '--river-mobile-branch': station.mobileBranch,
              } as CSSProperties}
              data-text-reveal-preserve-layout
            >
              <div className="info-river-station__card" id={station.id} tabIndex={-1} data-scroll-anchor>
                <p className="info-river-station__year">{station.year}</p>
                <h3 className="info-river-station__title">{station.title}</h3>
                <p className="info-river-station__detail">{station.detail}</p>
                {station.projectSlug ? (
                  <Link
                    className="info-river-station__link"
                    to={`/work/${station.projectSlug}`}
                    aria-label={`View case study for ${station.title}`}
                  >
                    View case study <ArrowUpRight size={13} aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
              <span className="info-river-station__anchor" aria-hidden="true">
                <span className="info-river-station__dot" />
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default InfoMilestones
