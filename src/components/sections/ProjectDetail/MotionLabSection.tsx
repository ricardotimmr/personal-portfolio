import ProjectDemoSection from './ProjectDemoSection'
import './MotionLab.css'

const loadMotionLab = () => import('./MotionLab')

type MotionLabSectionProps = {
  visitUrl?: string
  isPageTransitioning: boolean
}

function MotionLabSection({ visitUrl, isPageTransitioning }: MotionLabSectionProps) {
  return (
    <ProjectDemoSection
      anchor="motion-demo"
      title="Try the interaction"
      description="Choose an outcome and press Save to compare two kinds of feedback."
      className="motion-lab"
      loadPlayer={loadMotionLab}
      isPageTransitioning={isPageTransitioning}
      link={visitUrl ? { href: new URL('/editor', visitUrl).href, label: 'Open the full editor' } : undefined}
    />
  )
}

export default MotionLabSection
