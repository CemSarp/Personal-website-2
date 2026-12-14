import { ArrowDownToLine, BrainCircuit, Code, Layers } from 'lucide-react'
import skills from '../chatbot/skills.json'
import { education, profile } from '../content/profile.js'

const skillGroups = [
  ['Programming', Code, skills.programmingAndData],
  ['Machine learning', BrainCircuit, skills.dataScienceAndML],
  ['Software and data', Layers, skills.systemsAndDevelopment],
]

export default function About() {
  const { masters, undergraduate } = education

  return (
    <div className="site-container interior">
      <header className="page-heading about-heading">
        <h1>About</h1>
        <p className="lede">I’m Cem, an artificial intelligence MSc student in Edinburgh. My work spans language models, computer vision, and tools for software developers.</p>
        <a className="button button-primary" href={profile.cv} download>Download CV <ArrowDownToLine size={17} aria-hidden="true" /></a>
      </header>

      <section className="about-section" aria-labelledby="education">
        <h2 id="education">Education</h2>
        <div className="career-grid">
          <article className="career-card education-card">
            <div className="education-identity">
              <img className="affiliation-logo" src="/logos/edinburgh.png" alt="" width="128" height="58" />
              <p className="metadata career-meta">{masters.started} – {masters.expected} (expected)</p>
            </div>
            <h3>{masters.university}</h3>
            <p className="career-role">{masters.degree}</p>
          </article>
          <article className="career-card education-card">
            <div className="education-identity">
              <img className="affiliation-logo" src="/logos/sabanci.png" alt="" width="128" height="58" />
              <p className="metadata career-meta">{undergraduate.started} – {undergraduate.completed}</p>
            </div>
            <h3>{undergraduate.university}</h3>
            <p className="career-role">{undergraduate.degree}</p>
            <p className="career-summary">Minor in {undergraduate.minor} · GPA {undergraduate.gpa} · {undergraduate.scholarship}</p>
          </article>
        </div>
      </section>

      <section className="about-section" aria-labelledby="skills">
        <h2 id="skills">Technical skills</h2>
        <dl className="skills-list">
          {skillGroups.map(([label, Icon, technologies]) => (
            <div className="career-card skill-card" key={label}>
              <dt><Icon size={19} aria-hidden="true" /> {label}</dt>
              <dd>{technologies.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
