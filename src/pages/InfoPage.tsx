import SiteFooter from '../components/layout/SiteFooter/SiteFooter'
import InfoMilestones from './InfoMilestones'
import './InfoPage.css'

const SKILL_LANES = [
  {
    title: 'Frontend',
    items: ['React', 'TypeScript', 'JavaScript', 'HTML5', 'CSS3', 'Tailwind CSS', 'Vite'],
  },
  {
    title: 'Backend & Processing',
    items: ['Node.js', 'Sharp', 'REST API', 'Spring'],
  },
  {
    title: 'Languages & Platforms',
    items: ['Kotlin', 'Java', 'C', 'Postman'],
  },
  {
    title: 'Workflow',
    items: [
      'Docker',
      'Figma',
      'Git',
      'GitHub',
      'Visual Studio Code',
      'IntelliJ IDEA',
      'CLion',
      'ChatGPT',
      'Claude',
      'Gemini',
    ],
  },
]

function InfoPage({ isPageTransitioning }: { isPageTransitioning: boolean }) {
  return (
    <main className="info-page">
      <section className="info-section info-section--hero">
        <div className="info-hero">
          <h1 className="info-hero__title">
            Work, Study <span>& Skills</span>
          </h1>
          <p className="info-hero__copy">
            I design and build digital products with a strong focus on clarity, motion and structure.
            This page maps the path from my bachelor studies to current project work.
          </p>
        </div>
      </section>

      <InfoMilestones isPageTransitioning={isPageTransitioning} />

      <section className="info-section info-section--skills">
        <header className="info-skills-header">
          <h2 className="info-skills-header__title">[SKILLSET]</h2>
        </header>

        <div className="info-skills-lanes">
          {SKILL_LANES.map((lane, laneIndex) => (
            <article
              key={lane.title}
              className="info-skills-lane"
              style={{ transitionDelay: `${100 + laneIndex * 55}ms` }}
            >
              <h3 className="info-skills-lane__title">{lane.title}</h3>
              <ul className="info-skills-lane__list">
                {lane.items.map((item) => (
                  <li key={item} className="info-skills-lane__item">
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}

export default InfoPage
