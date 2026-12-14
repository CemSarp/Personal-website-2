import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { profile } from '../content/profile.js'

const navigation = [
  ['Projects', '/projects'],
  ['Experience', '/experience'],
  ['About', '/about'],
  ['Contact', '/contact'],
]

export default function Navbar() {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const toggle = useRef(null)
  const header = useRef(null)

  useEffect(() => setMenuOpen(false), [pathname])

  useEffect(() => {
    if (!menuOpen) return

    function closeOutside(event) {
      if (!header.current?.contains(event.target)) setMenuOpen(false)
    }

    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [menuOpen])

  function closeOnEscape(event) {
    if (event.key === 'Escape' && menuOpen) {
      setMenuOpen(false)
      toggle.current?.focus()
    }
  }

  return (
    <header ref={header} className="site-header site-container" onKeyDown={closeOnEscape}>
      <div className="header-inner">
        <Link className="wordmark" to="/">{profile.name}</Link>
        <button ref={toggle} className="menu-button" type="button" aria-controls="primary-navigation"
          aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          <span>{menuOpen ? 'Close' : 'Menu'}</span>
        </button>
        <nav id="primary-navigation" aria-label="Main navigation" data-open={menuOpen}>
          {navigation.map(([label, path]) => (
            <NavLink key={path} to={path} onClick={() => setMenuOpen(false)}>{label}</NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}
