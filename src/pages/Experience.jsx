import ExperienceLogo from '../components/ExperienceLogo.jsx'
import { experiences } from '../content/index.js'
import { formatMonthRange } from '../content/utils.js'

export default function Experience() {
  return (
    <div className="site-container interior">
      <header className="page-heading">
        <h1>Experience</h1>
        <p className="lede">Internships in applied computer vision, ERP development, and network operations.</p>
      </header>
      <div className="career-grid experience-grid">
        {experiences.map((item) => (
          <article className="career-card experience-card" key={item.id} id={item.id} tabIndex={-1}>
            <div className="experience-intro">
              <ExperienceLogo id={item.id} />
              <p className="metadata career-meta">
                <span>{formatMonthRange(item.startDate, item.endDate)}</span>
                <span>{item.location}</span>
              </p>
              <h2>{item.company}</h2>
              <p className="career-role">{item.title}</p>
              <p className="career-summary">{item.summary}</p>
            </div>
            <div className="experience-contributions">
              <h3>Contributions</h3>
              <ul className="highlights">
                {item.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
              </ul>
              <p className="metadata stack">{item.tags.join(' · ')}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
