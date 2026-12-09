import { useId, useState, type CSSProperties } from 'react'
import speakerSmall from '../../../assets/projects/demos/varia/field-speaker-640.webp'
import speakerLarge from '../../../assets/projects/demos/varia/field-speaker-1280.webp'
import './VariaModule.css'

const IMAGE_ASPECT = 3 / 2
const ACCENTS = {
  ember: { label: 'Ember', color: '#b43719' },
  indigo: { label: 'Indigo', color: '#334eb3' },
} as const
const LAYOUTS = {
  wide: { label: 'Wide', aspect: 16 / 9 },
  compact: { label: 'Compact', aspect: 4 / 3 },
} as const
const HOTSPOTS = [
  {
    title: 'Volume dial',
    description: 'The knurled edge gives your fingers a grip when turning the volume dial.',
    x: 0.45,
    y: 0.3,
  },
  {
    title: 'Speaker grille',
    description: 'The perforated front covers the speaker driver while leaving openings for sound.',
    x: 0.4,
    y: 0.6,
  },
  {
    title: 'Carry loop',
    description: 'A woven loop on the side gives you a place to hold the speaker while carrying it.',
    x: 0.815,
    y: 0.55,
  },
] as const

type Accent = keyof typeof ACCENTS
type Layout = keyof typeof LAYOUTS

const accentOptions: Accent[] = ['ember', 'indigo']
const layoutOptions: Layout[] = ['wide', 'compact']

function positionInCrop(position: number, visibleFraction: number) {
  return `${50 + (position - 0.5) * 100 / visibleFraction}%`
}

function VariaModule() {
  const instance = useId()
  const panelId = `${instance}-detail`
  const [accent, setAccent] = useState<Accent>('ember')
  const [layout, setLayout] = useState<Layout>('wide')
  const [activeHotspot, setActiveHotspot] = useState(0)
  const detail = HOTSPOTS[activeHotspot]
  const aspect = LAYOUTS[layout].aspect
  // The centered cover crop keeps either the full width or the full height of the photo.
  const visibleWidth = Math.min(1, aspect / IMAGE_ASPECT)
  const visibleHeight = Math.min(1, IMAGE_ASPECT / aspect)

  return (
    <div className="varia-module__player" style={{ '--varia-accent': ACCENTS[accent].color } as CSSProperties}>
      <div className="varia-module__controls">
        <fieldset className="varia-module__group">
          <legend>Accent</legend>
          <div className="varia-module__options">
            {accentOptions.map((option) => (
              <label className="varia-module__option" key={option}>
                <input
                  type="radio"
                  name={`${instance}-accent`}
                  value={option}
                  checked={accent === option}
                  onChange={() => setAccent(option)}
                />
                <span className="varia-module__swatch" aria-hidden="true" style={{ backgroundColor: ACCENTS[option].color }} />
                {ACCENTS[option].label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="varia-module__group">
          <legend>Layout</legend>
          <div className="varia-module__options">
            {layoutOptions.map((option) => (
              <label className="varia-module__option" key={option}>
                <input
                  type="radio"
                  name={`${instance}-layout`}
                  value={option}
                  checked={layout === option}
                  onChange={() => setLayout(option)}
                />
                {LAYOUTS[option].label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="varia-module__preview" data-layout={layout}>
        <div className="varia-module__image-frame" style={{ aspectRatio: aspect }}>
          <img
            src={speakerSmall}
            srcSet={`${speakerSmall} 640w, ${speakerLarge} 1280w`}
            sizes="auto, (max-width: 768px) calc(100vw - 32px), 650px"
            width={1280}
            height={853}
            loading="lazy"
            decoding="async"
            alt="Graphite portable speaker with a top dial, perforated front grille and woven carry loop"
          />
          {HOTSPOTS.map((hotspot, index) => (
            <button
              key={hotspot.title}
              type="button"
              className="varia-module__hotspot"
              aria-label={`${index + 1}. ${hotspot.title}`}
              aria-controls={panelId}
              aria-pressed={activeHotspot === index}
              style={{ left: positionInCrop(hotspot.x, visibleWidth), top: positionInCrop(hotspot.y, visibleHeight) }}
              onClick={() => setActiveHotspot(index)}
            >
              <span aria-hidden="true">{index + 1}</span>
            </button>
          ))}
        </div>

        <div id={panelId} className="varia-module__detail" aria-live="polite" aria-atomic="true">
          <span className="varia-module__detail-index" aria-hidden="true">{activeHotspot + 1}</span>
          <h3>{detail.title}</h3>
          <p>{detail.description}</p>
        </div>
      </div>

      <p className="varia-module__note">
        Keeping the explanation beside or below the image leaves the product visible while you explore its details.
      </p>
    </div>
  )
}

export default VariaModule
