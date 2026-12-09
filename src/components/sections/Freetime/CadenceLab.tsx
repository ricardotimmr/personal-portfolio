import { ArrowUpRight, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import './CadenceLab.css'

const minCadence = 50
const maxCadence = 110
const traceSeconds = 3
const motionPreference = typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)')

function CadenceLab() {
  const stageRef = useRef<HTMLDivElement>(null)
  const rotorRef = useRef<HTMLDivElement>(null)
  const traceRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<Animation | null>(null)
  const [cadence, setCadence] = useState(80)
  const [playMotion, setPlayMotion] = useState(true)
  const [reduceMotion, setReduceMotion] = useState(() => motionPreference?.matches ?? false)
  const [stageVisible, setStageVisible] = useState(() => typeof IntersectionObserver === 'undefined')
  const [pageVisible, setPageVisible] = useState(() => !document.hidden)
  const secondsPerTurn = 60 / cadence
  const rangeStyle = {
    '--cadence-range-progress': `${100 * (cadence - minCadence) / (maxCadence - minCadence)}%`,
  } as CSSProperties

  useEffect(() => {
    const stage = stageRef.current
    const onMotionChange = (event: MediaQueryListEvent) => setReduceMotion(event.matches)
    const onVisibilityChange = () => setPageVisible(!document.hidden)
    const observer = stage && typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => setStageVisible(entry.isIntersecting))
      : null

    if (stage) observer?.observe(stage)
    motionPreference?.addEventListener('change', onMotionChange)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      observer?.disconnect()
      motionPreference?.removeEventListener('change', onMotionChange)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  useEffect(() => {
    const rotor = rotorRef.current
    if (reduceMotion || typeof rotor?.animate !== 'function') return

    const animation = rotor.animate(
      [{ transform: 'rotate(0turn)' }, { transform: 'rotate(1turn)' }],
      { duration: 1000, iterations: Infinity, easing: 'linear' },
    )
    animation.pause()
    animation.currentTime = 0
    animationRef.current = animation

    return () => {
      animation.cancel()
      animationRef.current = null
    }
  }, [reduceMotion])

  useEffect(() => {
    const animation = animationRef.current
    if (!animation) return

    animation.updatePlaybackRate(cadence / 60)
    if (playMotion && stageVisible && pageVisible) {
      animation.play()
    } else {
      animation.pause()
    }
  }, [cadence, pageVisible, playMotion, reduceMotion, stageVisible])

  useEffect(() => {
    const canvas = traceRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const { width, height } = canvas
    context.clearRect(0, 0, width, height)
    context.beginPath()
    for (let x = 0; x <= width; x += 1) {
      const time = x / width * traceSeconds
      const y = height * (0.5 - 0.34 * Math.cos(2 * Math.PI * time / secondsPerTurn))
      if (x === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.lineWidth = 4.5
    context.strokeStyle = '#db4141'
    context.stroke()
  }, [secondsPerTurn])

  return (
    <section
      id="cadence-lab"
      className="cadence-lab"
      aria-labelledby="cadence-lab-title"
      tabIndex={-1}
      data-scroll-anchor
      data-text-reveal-exclude
    >
      <div className="freetime-container">
        <header className="cadence-lab__header">
          <div>
            <p className="freetime-kicker">[MOTION STUDY]</p>
            <h2 id="cadence-lab-title">Cadence lab</h2>
          </div>
          <p>Change the cadence to see how quickly the crank turns and how that rhythm reads as a trace.</p>
        </header>

        <div className="cadence-lab__panel">
          <div className="cadence-lab__stage" ref={stageRef} aria-hidden="true">
            <span className="cadence-lab__stage-label">Crank rotation</span>
            <div className="cadence-lab__dial">
              <div className="cadence-lab__rotor" ref={rotorRef} />
              <span className="cadence-lab__hub" />
            </div>
            <span className="cadence-lab__scale">1 turn / 360°</span>
          </div>

          <div className="cadence-lab__interface">
            <div className="cadence-lab__readout">
              <div>
                <label htmlFor="cadence-lab-slider">Simulated cadence</label>
                <output className="cadence-lab__value" htmlFor="cadence-lab-slider" aria-live="off">
                  {cadence}{' '}<span>RPM</span>
                </output>
              </div>
              <dl className="cadence-lab__period">
                <dt>Time per turn</dt>
                <dd>{secondsPerTurn.toFixed(2)} s</dd>
              </dl>
            </div>

            <div className="cadence-lab__control">
              <input
                type="range"
                id="cadence-lab-slider"
                min={minCadence}
                max={maxCadence}
                step={1}
                value={cadence}
                style={rangeStyle}
                aria-valuetext={`${cadence} revolutions per minute`}
                onChange={(event) => setCadence(event.currentTarget.valueAsNumber)}
              />
              <div className="cadence-lab__limits">
                <span>{minCadence} RPM</span>
                <span>{maxCadence} RPM</span>
              </div>
            </div>

            <figure className="cadence-lab__trace">
              <figcaption>Vertical pedal position</figcaption>
              <canvas
                ref={traceRef}
                width={960}
                height={230}
                role="img"
                aria-label={`Simulated pedal position over ${traceSeconds} seconds at ${cadence} revolutions per minute. Each wave is one full turn.`}
              />
              <div className="cadence-lab__time-axis" aria-hidden="true">
                <span>0 s</span>
                <span>1 s</span>
                <span>2 s</span>
                <span>{traceSeconds} s</span>
              </div>
            </figure>

            <div className="cadence-lab__playback">
              {reduceMotion ? (
                <p>Reduced motion is on. The curve shows the rhythm.</p>
              ) : (
                <button type="button" onClick={() => setPlayMotion((playing) => !playing)}>
                  {playMotion ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
                  {playMotion ? 'Pause rotation' : 'Play rotation'}
                </button>
              )}
            </div>
          </div>
        </div>

        <Link className="freetime-link" to="/work/pp-trainer">
          Explore the PP Trainer project <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}

export default CadenceLab
