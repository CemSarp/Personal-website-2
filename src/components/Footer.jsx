import { Github, Linkedin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { profile } from '../content/profile.js'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container footer-inner">
        <Link className="wordmark" to="/">{profile.name}</Link>
        <nav aria-label="Footer">
          <a href={profile.github}><Github size={16} aria-hidden="true" /> GitHub</a>
          <a href={profile.linkedin}><Linkedin size={16} aria-hidden="true" /> LinkedIn</a>
          <a href={profile.cv}>CV (PDF)</a>
        </nav>
      </div>
    </footer>
  )
}
