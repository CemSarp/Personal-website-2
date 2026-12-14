import { ArrowDownToLine, ArrowRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import portrait from '../assets/profile2.jpeg'
import { experiences, featuredProjects } from '../content/index.js'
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
        <ul className="featured-list">
          {featuredProjects.map((project) => (
            <li key={project.id}>
              <Link className="featured-project" to={`/projects#${project.id}`}>
                <span className="metadata feature-category">{project.category}</span>
                <div className="feature-copy">
                  <h3>{project.title}</h3>
                  <p>{project.summary}</p>
                </div>
                <ArrowRight className="feature-arrow" size={20} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {latestExperience && (
        <section className="home-experience" aria-labelledby="recent-experience">
          <h2 id="recent-experience">Recent experience</h2>
          <p><strong>{latestExperience.company}</strong> · {latestExperience.title}</p>
          <Link className="text-link" to="/experience">Experience <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
      )}
    </div>
  )
}
