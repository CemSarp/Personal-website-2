import { ArrowDown, ArrowDownToLine, ArrowRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import portrait from '../assets/profile2.jpeg'
import ProjectCover from '../components/ProjectCover.jsx'
import ExperienceLogo from '../components/ExperienceLogo.jsx'
import { experiences, featuredProjects } from '../content/index.js'
import { formatMonthRange } from '../content/utils.js'
import { education, profile } from '../content/profile.js'

export default function Home() {
  const { masters } = education
  const latestExperience = experiences[0]

  return (
    <div className="site-container">
      <section className="hero">
        <div className="hero-copy">
          <p className="metadata location"><MapPin size={14} aria-hidden="true" /> {profile.location}</p>
          <h1>{profile.name}</h1>
          <p className="hero-role">{masters.degree} · {masters.university}</p>
          <p className="lede">I build and evaluate machine learning models, and develop software for the people who use them.</p>
          <div className="actions">
            <Link className="button button-primary" to="/projects">View projects <ArrowRight size={17} aria-hidden="true" /></Link>
            <a className="button button-quiet" href={profile.cv} download>Download CV <ArrowDownToLine size={16} aria-hidden="true" /></a>
            {latestExperience && (
              <Link className="text-link" to="/#recent-experience">
                Recent experience <ArrowDown size={16} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
        <div className="portrait-frame">
          <img className="hero-portrait" src={portrait} alt="Cem Sarp Takım" width="675" height="900" />
        </div>
      </section>

      <section className="home-work" aria-labelledby="selected-work">
        <div className="section-heading">
          <h2 id="selected-work">Selected work</h2>
          <Link className="text-link" to="/projects">All projects <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <ul className="home-project-grid">
          {featuredProjects.map((project) => (
            <li key={project.id}>
              <Link className="project-card project-card-link" to={`/projects#${project.id}`}>
                <ProjectCover project={project} />
                <div className="project-card-body">
                  <p className="metadata project-meta">{project.category}</p>
                  <h3>{project.title} <ArrowRight size={17} aria-hidden="true" /></h3>
                  <p className="project-summary">{project.summary}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {latestExperience && (
        <section className="home-experience" aria-labelledby="recent-experience">
          <div className="section-heading">
            <h2 id="recent-experience" tabIndex={-1}>Recent experience</h2>
            <Link className="text-link" to="/experience">All experience <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <Link className="career-card home-career-card" to={`/experience#${latestExperience.id}`}>
            <div className="home-career-identity">
              <ExperienceLogo id={latestExperience.id} />
              <div>
                <h3>{latestExperience.company}</h3>
                <p className="career-role">{latestExperience.title}</p>
                <p className="metadata">{formatMonthRange(latestExperience.startDate, latestExperience.endDate)}</p>
              </div>
            </div>
            <p className="home-career-outcome">{latestExperience.highlights.at(-1) ?? latestExperience.summary}</p>
            <ArrowRight className="home-career-arrow" size={20} aria-hidden="true" />
          </Link>
        </section>
      )}
    </div>
  )
}
