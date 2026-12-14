import { ArrowUpRight } from 'lucide-react'
import { projects } from '../content/index.js'

export default function Projects() {
  return (
    <div className="site-container interior">
      <header className="page-heading">
        <h1>Projects</h1>
        <p className="lede">Applied machine learning, developer tooling, and full-stack software.</p>
      </header>
      <div className="record-list">
        {projects.map((project) => (
          <article className="record" key={project.id} id={project.id} tabIndex={-1}>
            <div className="record-meta metadata">
              <span>{project.category}</span>
              <time dateTime={project.date}>{project.date.slice(0, 4)}</time>
            </div>
            <div>
              <h2>{project.title}</h2>
              <p>{project.summary}</p>
              <ul className="highlights">
                {project.highlights.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <p className="metadata stack">{project.tags.join(' · ')}</p>
              {project.links.length > 0 && (
                <div className="record-links">
                  {project.links.map(({ label, url }) => (
                    <a className="text-link" href={url} key={url} aria-label={`${label} for ${project.title}`}>
                      {label} <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
