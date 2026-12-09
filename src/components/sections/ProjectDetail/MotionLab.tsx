import { Check, CircleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

type Outcome = 'success' | 'error'

const OUTCOMES = ['success', 'error'] as const
const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
const motionPreference = typeof window === 'undefined' ? null : window.matchMedia(reducedMotionQuery)

// Semantic Motion Framework mappings, easing curves and pulse timing at 208a5df.
const feedback = {
  success: {
    label: 'Success',
    duration: 250,
    easing: 'cubic-bezier(0, 0, 0.2, 1)',
    transforms: ['scale(1)', 'scale(1.05)', 'scale(1)'],
    offsets: [0, 0.45, 1],
    message: 'Project saved.',
    rationale: 'A brief pulse settles quickly to signal that the action is complete.',
    stillRationale: 'The check mark and the Saved label confirm that the action is complete.',
  },
  error: {
    label: 'Error',
    duration: 350,
    easing: 'cubic-bezier(0.4, 0, 0.6, 1)',
    transforms: [0, -8, 8, -8, 8, -4, 0].map((px) => `translateX(${px}px)`),
    offsets: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1],
    message: 'Enter a project name first.',
    rationale: 'A short horizontal shake echoes a head shake, signaling that the action was rejected.',
    stillRationale: 'The warning icon and the instruction show why the action was rejected.',
  },
}

function getMotion(outcome: Outcome) {
  const { duration, easing, offsets, transforms } = feedback[outcome]
  return {
    duration,
    keyframes: transforms.map((transform, index) => ({ transform, offset: offsets[index], easing })),
  }
}

function getCode(outcome: Outcome) {
  const { keyframes, duration } = getMotion(outcome)
  const rows = keyframes.map(({ transform, offset, easing }) =>
    `  { transform: '${transform}', offset: ${offset}, easing: '${easing}' },`)
  return ['buttonSurface.animate([', ...rows, `], { duration: ${duration} });`].join('\n')
}

function MotionLab() {
  const optionName = useId()
  const surfaceRef = useRef<HTMLSpanElement>(null)
  const animationRef = useRef<Animation | null>(null)
  const attemptNumber = useRef(0)
  const [outcome, setOutcome] = useState<Outcome>('success')
  const [attempt, setAttempt] = useState<{ outcome: Outcome; number: number } | null>(null)
  const [reduceMotion, setReduceMotion] = useState(false)
  const [systemReducesMotion, setSystemReducesMotion] = useState(() => motionPreference?.matches ?? false)
  const isMotionReduced = reduceMotion || systemReducesMotion
  const result = attempt?.outcome
  const status = result ? feedback[result].message : ''

  useEffect(() => {
    const updatePreference = (event: MediaQueryListEvent) => {
      if (event.matches) animationRef.current?.cancel()
      setSystemReducesMotion(event.matches)
    }
    motionPreference?.addEventListener('change', updatePreference)
    return () => {
      motionPreference?.removeEventListener('change', updatePreference)
      animationRef.current?.cancel()
    }
  }, [])

  const play = () => {
    animationRef.current?.cancel()
    attemptNumber.current += 1
    setAttempt({ outcome, number: attemptNumber.current })

    const surface = surfaceRef.current
    if (isMotionReduced || motionPreference?.matches || typeof surface?.animate !== 'function') return

    const { keyframes, duration } = getMotion(outcome)
    animationRef.current = surface.animate(keyframes, { duration })
  }

  return (
    <>
      <div className="motion-lab__controls">
        <fieldset className="motion-lab__outcomes">
          <legend>Outcome</legend>
          <div className="motion-lab__options">
            {OUTCOMES.map((option) => (
              <label className="motion-lab__option" key={option}>
                <input
                  type="radio"
                  name={optionName}
                  value={option}
                  checked={outcome === option}
                  onChange={() => {
                    animationRef.current?.cancel()
                    setOutcome(option)
                    setAttempt(null)
                  }}
                />
                {feedback[option].label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="motion-lab__motion">
          <label>
            <input
              type="checkbox"
              checked={isMotionReduced}
              disabled={systemReducesMotion}
              onChange={(event) => {
                if (event.currentTarget.checked) animationRef.current?.cancel()
                setReduceMotion(event.currentTarget.checked)
              }}
            />
            Reduced motion
          </label>
          {systemReducesMotion ? <small>On in your system settings</small> : null}
        </div>
      </div>

      <div className="motion-lab__stage">
        <button type="button" className="motion-lab__action" data-result={result} onClick={play}>
          <span ref={surfaceRef} className="motion-lab__surface">
            {result === 'success' ? <Check size={18} aria-hidden="true" /> : null}
            {result === 'error' ? <CircleAlert size={18} aria-hidden="true" /> : null}
            <span>{result === 'success' ? 'Saved' : 'Save'}</span>
          </span>
        </button>
      </div>

      <p className="motion-lab__status" role="status" aria-atomic="true" data-result={result}>
        {attempt && attempt.number > 1 ? <span className="motion-lab__sr-only">Attempt {attempt.number}. </span> : null}
        {status}
      </p>
      <p className="motion-lab__rationale">
        {isMotionReduced ? feedback[outcome].stillRationale : feedback[outcome].rationale}
      </p>

      <details className="motion-lab__code">
        <summary>View code</summary>
        <pre tabIndex={0} aria-label="Animation code"><code>{getCode(outcome)}</code></pre>
      </details>
    </>
  )
}

export default MotionLab
