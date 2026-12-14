import { useEffect } from 'react'
import { Link, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { Analytics } from '@vercel/analytics/react'

import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import ChatWidget from './chatbot/ChatWidget.jsx'
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Projects from './pages/Projects.jsx'
import Contact from './pages/Contact.jsx'
import Experience from './pages/Experience.jsx'
import { profile } from './content/profile.js'
import { siteOrigin, sitePages } from './content/sitePages.js'

function NotFound() {
  return (
    <section className="site-container interior">
      <p className="metadata">404</p>
      <h1>Page not found</h1>
      <Link className="text-link" to="/">Back to home</Link>
    </section>
  )
}

export default function App() {
  const { pathname, hash } = useLocation()
  const navigation = useNavigationType()
  const page = pathname.replace(/\/$/, '') || '/'
  const metadata = sitePages[page]

  useEffect(() => {
    document.title = metadata?.title ?? `Page not found · ${profile.name}`
    if (!metadata) return
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', siteOrigin + page)
    document.querySelector('meta[name="description"]')?.setAttribute('content', metadata.description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', metadata.title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', metadata.description)
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', siteOrigin + page)
  }, [metadata, page])

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      if (navigation === 'PUSH') document.getElementById('main-content')?.focus({ preventScroll: true })
      return
    }

    const target = document.getElementById(hash.slice(1))
    target?.scrollIntoView()
    target?.focus({ preventScroll: true })
  }, [pathname, hash, navigation])

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/experience" element={<Experience />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <ChatWidget />
      <Analytics />
      <SpeedInsights />
    </>
  )
}
