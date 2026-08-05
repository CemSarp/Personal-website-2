import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { projects } from '../content/index.js'

function TypingText({ text, delay = 0, speed = 40 }) {
  const [displayed, setDisplayed] = useState('')
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const timeout = setTimeout(() => setStarted(true), delay)
    return () => clearTimeout(timeout)
  }, [delay])

  useEffect(() => {
    if (!started) return undefined

    let index = 0
    setDisplayed('')
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, index + 1))
      index += 1
      if (index >= text.length) clearInterval(interval)
    }, speed)

    return () => clearInterval(interval)
  }, [started, text, speed])

  return (
    <span>
      {displayed}
      {displayed.length < text.length && started && <span className="animate-pulse">█</span>}
    </span>
  )
}

function ProjectCard({ project, index }) {
  return (
    <article
      className="group relative overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-900/70 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/30 hover:bg-slate-900/85 hover:shadow-[0_0_30px_rgba(34,211,238,0.08)]"
      style={{ animation: `proj-fadeInUp 0.7s ease ${index * 0.12}s both` }}
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent opacity-80" />

      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="shrink-0 rounded-xl border border-slate-700/50 bg-slate-950/50 p-3 text-emerald-300 text-xl leading-none" aria-hidden="true">
              {project.emoji}
            </div>

            <div className="min-w-0">
              <h3 className="text-white font-bold text-lg sm:text-xl leading-tight">{project.title}</h3>
              <p className="text-slate-400 text-sm font-medium mt-1">Portfolio project</p>
            </div>
          </div>

          <span
            className="shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-mono"
            style={{
              color: project.accentColor,
              borderColor: `${project.accentColor}55`,
              backgroundColor: `${project.accentColor}15`,
            }}
          >
            {project.category}
          </span>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed mb-4">{project.summary}</p>

        <ul className="space-y-2.5 mb-5">
          {project.highlights.map((highlight) => (
            <li key={highlight} className="flex items-start gap-2 text-sm text-slate-300 leading-relaxed">
              <span className="mt-0.5 shrink-0 font-mono text-xs text-emerald-400">▸</span>
              <span>{highlight}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-2 mb-5">
          {project.tags.map((tag) => (
            <span key={tag} className="rounded-md border border-slate-600/50 bg-slate-800/50 px-2.5 py-1 text-xs font-mono text-slate-300 transition-colors hover:border-emerald-500/40 hover:text-emerald-300">
              {tag}
            </span>
          ))}
        </div>

        {project.links.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {project.links.map((link) => (
              <a
                key={`${link.label}-${link.url}`}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-mono text-emerald-300 transition-all duration-300 hover:border-emerald-400/50 hover:bg-emerald-500/15"
              >
                <ExternalLink size={14} />
                {link.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}

export default function Projects() {
  const [showTerminal, setShowTerminal] = useState(false)
  const tagCount = new Set(projects.flatMap((project) => project.tags)).size
  const linkCount = projects.reduce((count, project) => count + project.links.length, 0)

  useEffect(() => {
    const timeout = setTimeout(() => setShowTerminal(true), 300)
    return () => clearTimeout(timeout)
  }, [])

  return (
    <>
      <style>{`
        @keyframes proj-fadeInUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <main className="min-h-screen bg-transparent px-4 pb-20 pt-24 text-white sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-6">
            {showTerminal && (
              <div className="inline-flex items-center gap-2 mb-1 px-4 py-2 rounded-full bg-slate-900/80 border border-slate-700/50 text-sm font-mono text-emerald-400">
                <span className="text-slate-500 hidden sm:inline">~/portfolio</span>
                <span className="text-slate-600">$</span>
                <TypingText text="ls projects --newest-first" delay={200} speed={35} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {projects.map((project, index) => <ProjectCard key={project.id} project={project} index={index} />)}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-xs font-mono sm:gap-6">
            {[
              { label: 'projects', value: String(projects.length), icon: '⬡' },
              { label: 'links', value: String(linkCount), icon: '⎇' },
              { label: 'technologies', value: String(tagCount), icon: '◈' },
            ].map((stat) => (
              <div key={stat.label} className="flex items-center gap-1.5 text-slate-400">
                <span className="text-emerald-500">{stat.icon}</span>
                <span className="font-bold text-white">{stat.value}</span>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <span className="text-xs font-mono text-slate-600">— more builds incoming...</span>
          </div>
        </div>
      </main>
    </>
  )
}
