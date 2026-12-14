import { ArrowDownToLine } from 'lucide-react'
import ChatWidget from '../chatbot/ChatWidget.jsx'
import skills from '../chatbot/skills.json'
import { education, profile } from '../content/profile.js'

export default function About() {
  const { masters, undergraduate } = education

  return (
    <div className="site-container interior">
      <header className="page-heading">
        <h1>About</h1>
        <p className="lede">I’m Cem, an artificial intelligence MSc student in Edinburgh. My work spans language models, computer vision, and tools for software developers.</p>
        <a className="text-link" href={profile.cv} download>Download CV <ArrowDownToLine size={16} aria-hidden="true" /></a>
      </header>

      <section className="about-section" aria-labelledby="education">
        <h2 id="education">Education</h2>
        <div className="record-list">
          <article className="record">
            <p className="metadata">{masters.started} – {masters.expected} (expected)</p>
            <div>
              <h3>{masters.university}</h3>
              <p className="record-role">{masters.degree}</p>
            </div>
          </article>
          <article className="record">
            <p className="metadata">{undergraduate.started} – {undergraduate.completed}</p>
            <div>
              <h3>{undergraduate.university}</h3>
              <p className="record-role">{undergraduate.degree}</p>
              <p>Minor in {undergraduate.minor} · GPA {undergraduate.gpa} · {undergraduate.scholarship}</p>
            </div>
          </article>
        </div>
      </section>

      <section className="about-section" aria-labelledby="skills">
        <h2 id="skills">Technical skills</h2>
        <dl className="skills-list">
          <div><dt>Programming</dt><dd>{skills.programmingAndData.join(', ')}</dd></div>
          <div><dt>Machine learning</dt><dd>{skills.dataScienceAndML.join(', ')}</dd></div>
          <div><dt>Software and data</dt><dd>{skills.systemsAndDevelopment.join(', ')}</dd></div>
        </dl>
      </section>

      <ChatWidget />
    </div>
  )
}
