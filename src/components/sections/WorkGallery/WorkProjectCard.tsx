import { Link } from 'react-router-dom'
import type { MouseEventHandler } from 'react'
import ResponsiveImage from '../../common/ResponsiveImage'
import { getCoverImageSizes } from '../../common/getCoverImageSizes'
import { type ProjectRecord } from '../../../data/projects'

type WorkProjectCardProps = {
  project: ProjectRecord
  onImageLoad: () => void
  onProjectClick: MouseEventHandler<HTMLAnchorElement>
}

// Mirrors the media box dimensions in WorkPage.css.
const coverSizes = [
  { media: '(max-width: 768px)', width: 'calc(100vw - 32px)', height: 'clamp(360px, 122vw, 620px)' },
  { media: '(max-width: 1100px)', width: 'clamp(290px, 42.727vw, 470px)', height: 'clamp(398px, 57.909vw, 640px)' },
  { width: 'clamp(338px, 36.111vw, 520px)', height: 'clamp(464px, 49.722vw, 715px)' },
]

function WorkProjectCard({ project, onImageLoad, onProjectClick }: WorkProjectCardProps) {
  const image = project.thumbnailImage

  return (
    <article className="work-project">
      <Link
        className="work-project__media"
        to={`/work/${project.slug}`}
        aria-label={`Open ${project.title}`}
        onClick={onProjectClick}
      >
        <ResponsiveImage
          className="work-project__image"
          image={{ ...image, sizes: getCoverImageSizes(image, coverSizes) }}
          loading="eager"
          onLoad={onImageLoad}
        />
        <div className="work-project-action" aria-hidden="true">
          <span className="work-project-action__cluster">
            <span className="work-project-action__outer" />
            <span className="work-project-action__inner" />
          </span>
          <span className="work-project-action__text-wrap">
            <span className="work-project-action__text">OPEN PROJECT</span>
          </span>
        </div>
      </Link>
    </article>
  )
}

export default WorkProjectCard
