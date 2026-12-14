import { useState } from 'react'
import { ArrowRight, Github, Linkedin } from 'lucide-react'
import { FORM_ENDPOINT, sendMessage } from '../contact.js'
import { profile } from '../content/profile.js'

export default function Contact() {
  const [status, setStatus] = useState('idle')

  async function handleSubmit(event) {
    event.preventDefault()
    if (status === 'sending') return

    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    if (['name', 'email', 'message'].some((name) => !fields[name].trim())) {
      setStatus('invalid')
      return
    }

    setStatus('sending')
    const sent = await sendMessage(fields)
    if (sent) form.reset()
    setStatus(sent ? 'success' : 'error')
  }

  return (
    <div className="site-container interior">
      <header className="page-heading">
        <h1>Contact</h1>
        <p className="lede">For graduate roles, project questions, or collaborations, send me a message.</p>
      </header>

      <div className="contact-layout">
        <form action={FORM_ENDPOINT} method="post" onSubmit={handleSubmit}>
          <fieldset disabled={status === 'sending'} className="form-fields">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" autoComplete="name" required maxLength={100} />
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
            <label htmlFor="message">Message</label>
            <textarea id="message" name="message" rows={6} required maxLength={5000} />

            <div className="form-trap" aria-hidden="true">
              <label htmlFor="gotcha">Leave this field empty</label>
              <input id="gotcha" name="_gotcha" autoComplete="off" tabIndex={-1} />
            </div>

            <button className="button button-primary" type="submit">
              {status === 'sending' ? 'Sending…' : 'Send message'} <ArrowRight size={17} aria-hidden="true" />
            </button>
          </fieldset>
          <div className="form-feedback" role="status">
            {status === 'sending' && 'Sending your message…'}
            {status === 'success' && 'Thanks. Your message has been sent.'}
          </div>
          {status === 'error' && <p className="form-error" role="alert">Your message could not be sent. Your draft is still here. Please try again.</p>}
          {status === 'invalid' && <p className="form-error" role="alert">Enter your name, email, and a message before sending.</p>}
        </form>

        <aside className="contact-links" aria-labelledby="profiles">
          <h2 id="profiles">Profiles</h2>
          <div>
            <a className="text-link" href={profile.linkedin}><Linkedin size={16} aria-hidden="true" /> LinkedIn</a>
            <a className="text-link" href={profile.github}><Github size={16} aria-hidden="true" /> GitHub</a>
          </div>
        </aside>
      </div>
    </div>
  )
}
