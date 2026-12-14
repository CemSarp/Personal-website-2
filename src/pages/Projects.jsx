import { ArrowUpRight, ChevronDown } from 'lucide-react'
import ProjectCover from '../components/ProjectCover.jsx'
import { featuredProjects, projects } from '../content/index.js'

const moreProjects = projects.filter((project) => !featuredProjects.includes(project))

function ProjectCard({ project, featured = false }) {
  return (
    <article className="project-card" id={project.id} tabIndex={-1}>
      {featured && <ProjectCover project={project} />}
      <div className="project-card-body">
        <p className="metadata project-meta">
          {project.category} <span aria-hidden="true">·</span> <time dateTime={project.date}>{project.date.slice(0, 4)}</time>
        </p>
        <h3>{project.title}</h3>
        <p className="project-summary">{project.summary}</p>
        <details className="project-details">
          <summary>Project details <ChevronDown size={16} aria-hidden="true" /></summary>
          <ul className="highlights">
            {project.highlights.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <p className="metadata stack">{project.tags.join(' · ')}</p>
        </details>
        {project.links.length > 0 && (
          <div className="project-links">
            {project.links.map(({ label, url }) => (
              <a className="text-link" href={url} key={url} aria-label={`${label} for ${project.title}`}>
                {label} <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}

export default function Projects() {
  return (
    <div className="site-container interior">
      <header className="page-heading">
        <h1>Projects</h1>
        <p className="lede">Applied machine learning, developer tooling, and full-stack software.</p>
      </header>
      <section className="project-section" aria-labelledby="featured-projects">
        <h2 id="featured-projects">Featured projects</h2>
        <div className="project-gallery">
          {featuredProjects.map((project) => <ProjectCard key={project.id} project={project} featured />)}
        </div>
      </section>
      <section className="project-section" aria-labelledby="more-projects">
        <h2 id="more-projects">More projects</h2>
        <div className="project-grid">
          {moreProjects.map((project) => <ProjectCard key={project.id} project={project} />)}
        </div>
      </section>
    </div>
  )
}
