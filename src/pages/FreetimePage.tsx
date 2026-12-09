import { ArrowDownRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import ResponsiveImage from '../components/common/ResponsiveImage'
import SiteFooter from '../components/layout/SiteFooter/SiteFooter'
import CadenceLab from '../components/sections/Freetime/CadenceLab'
import cyclingSmall from '../assets/images/freetime-cycling-w640.avif'
import cyclingMedium from '../assets/images/freetime-cycling-w960.avif'
import cyclingLarge from '../assets/images/freetime-cycling-w1440.avif'
import cyclingFallback from '../assets/images/freetime-cycling-w1280.jpg'
import './FreetimePage.css'

const cyclingImage = {
  alt: 'Two road cyclists leaning into a bend on an open road',
  src: cyclingFallback,
  avifSrcSet: `${cyclingSmall} 640w, ${cyclingMedium} 960w, ${cyclingLarge} 1440w`,
  sizes: '(max-width: 760px) calc(100vw - 32px), (max-width: 1440px) 49vw, 710px',
}

const disciplines = [
  {
    name: 'Triathlon',
    description: 'Swimming, riding and running in one race. Each transition brings a different rhythm.',
  },
  {
    name: 'Half marathons',
    description: 'Over 21.1 km, finding a pace I can hold is as much a part of the race as the finish.',
  },
  {
    name: 'Road racing',
    description: 'Reading the group, finding the right wheel and knowing when to go.',
  },
]

function FreetimePage() {
  return (
    <main className="freetime-page">
      <header className="freetime-hero">
        <div className="freetime-container">
          <div className="freetime-hero__feature">
            <div className="freetime-hero__intro">
              <p className="freetime-kicker">[FREETIME]</p>
              <h1 className="freetime-hero__title">
                Always in <span>motion.</span>
              </h1>
              <p className="freetime-hero__copy">
                Away from the desk, I swim, ride and run. This is where my training and racing meet the
                things I build for the web.
              </p>
              <Link className="freetime-link" to="#cadence-lab">
                Try the cadence lab <ArrowDownRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <ResponsiveImage
              className="freetime-hero__image"
              image={cyclingImage}
              fetchPriority="high"
              decoding="async"
            />
          </div>

          <ul className="freetime-disciplines" aria-label="The sports I race">
            {disciplines.map(({ name, description }) => (
              <li key={name}>
                <h2>{name}</h2>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </div>
      </header>

      <CadenceLab />
      <SiteFooter />
    </main>
  )
}

export default FreetimePage
