import { experiences } from '../content/index.js'
import { formatMonthRange } from '../content/utils.js'

const logos = {
  'aselsan-image-processing': '/logos/aselsan.png',
  'ias-erp-consultancy': '/logos/ias.png',
  'bnt-pro-network-systems': '/logos/bnt-pro.png',
}

export default function Experience() {
  return (
    <div className="site-container interior">
      <header className="page-heading">
        <h1>Experience</h1>
        <p className="lede">Internships in applied computer vision, ERP development, and network operations.</p>
      </header>
      <div className="record-list">
        {experiences.map((item) => (
          <article className="record" key={item.id}>
            <div className="affiliation-meta metadata">
              {logos[item.id] && <img className="affiliation-logo" src={logos[item.id]} alt="" width="128" height="58" />}
              <div className="record-meta">
                <span>{formatMonthRange(item.startDate, item.endDate)}</span>
                <span>{item.location}</span>
              </div>
            </div>
            <div>
              <h2>{item.company}</h2>
              <p className="record-role">{item.title}</p>
              <p>{item.summary}</p>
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
