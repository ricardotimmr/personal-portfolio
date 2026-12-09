import { useEffect, useRef, useState, type ComponentType } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import './ProjectDemoSection.css'

type ProjectDemoSectionProps = {
  anchor: string
  title: string
  description: string
  className: string
  loadPlayer: () => Promise<{ default: ComponentType }>
  isPageTransitioning: boolean
  link?: { href: string; label: string }
}

function ProjectDemoSection({
  anchor, title, description, className, loadPlayer, isPageTransitioning, link,
}: ProjectDemoSectionProps) {
  const { hash } = useLocation()
  const sectionRef = useRef<HTMLElement>(null)
  const [Player, setPlayer] = useState<ComponentType | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const openFromFragment = hash === `#${anchor}`

  useEffect(() => {
    const section = sectionRef.current
    if (!section || Player || loadFailed || isPageTransitioning) return

    let active = true
    let observer: IntersectionObserver | undefined

    const startLoading = () => {
      observer?.disconnect()
      void loadPlayer().then(
        ({ default: Component }) => { if (active) setPlayer(() => Component) },
        () => { if (active) setLoadFailed(true) },
      )
    }

    if (openFromFragment || typeof IntersectionObserver === 'undefined') {
      startLoading()
    } else {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) startLoading()
      }, { rootMargin: '240px 0px' })
      observer.observe(section)
    }

    return () => {
      active = false
      observer?.disconnect()
    }
  }, [Player, isPageTransitioning, loadFailed, loadPlayer, openFromFragment])

  return (
    <section
      ref={sectionRef}
      className={`project-demo ${className}`}
      id={anchor}
      tabIndex={-1}
      aria-label={title}
      data-scroll-anchor
      data-text-reveal-exclude
      data-minimap-static={title}
    >
      <header className="project-demo__header">
        <h2>{title}</h2>
        <p>{description}</p>
      </header>

      <div className="project-demo__panel">
        {Player ? <Player /> : loadFailed ? (
          <p className="project-demo__fallback" role="status">The preview could not load.</p>
        ) : <div className="project-demo__placeholder" aria-hidden="true" />}
      </div>

      {link ? (
        <a className="project-demo__link" href={link.href} target="_blank" rel="noreferrer">
          {link.label} <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      ) : null}
    </section>
  )
}

export default ProjectDemoSection
