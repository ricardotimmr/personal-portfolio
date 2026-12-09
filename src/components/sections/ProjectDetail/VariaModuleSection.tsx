import ProjectDemoSection from './ProjectDemoSection'

const loadVariaModule = () => import('./VariaModule')

function VariaModuleSection({ isPageTransitioning }: { isPageTransitioning: boolean }) {
  return (
    <ProjectDemoSection
      anchor="varia-demo"
      title="Explore the product module"
      description="Select a hotspot on the speaker, then try a different accent or layout."
      className="varia-module"
      loadPlayer={loadVariaModule}
      isPageTransitioning={isPageTransitioning}
      link={{ href: 'https://praxisprojekt-2025-varia.vercel.app/', label: 'Open the Varia prototype' }}
    />
  )
}

export default VariaModuleSection
