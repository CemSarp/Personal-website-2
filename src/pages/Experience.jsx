import { useEffect, useRef, useState } from 'react'
import { experiences } from '../content/index.js'
import { formatMonthRange } from '../content/utils.js'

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

  return <span>{displayed}{displayed.length < text.length && started && <span className="animate-pulse">█</span>}</span>
}

function GlowDot({ active }) {
  return (
    <div className="relative flex items-center justify-center w-5 h-5">
      {active && <div className="absolute w-5 h-5 rounded-full bg-emerald-400 opacity-30 animate-ping" />}
      <div className={`w-3 h-3 rounded-full border-2 transition-all duration-500 ${active ? 'bg-emerald-400 border-emerald-300 shadow-[0_0_12px_#4ade80]' : 'bg-slate-600 border-slate-500'}`} />
    </div>
  )
}

function ExperienceCard({ experience, index, isActive, onClick }) {
  const [visible, setVisible] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true)
    }, { threshold: 0.1 })

    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className="relative cursor-pointer"
      onClick={onClick}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateX(0)' : 'translateX(-32px)',
        transition: `opacity 0.6s ease ${index * 0.2}s, transform 0.6s ease ${index * 0.2}s`,
      }}
    >
      <div className={`relative overflow-hidden rounded-xl border transition-all duration-300 ${isActive ? 'border-emerald-500/60 bg-slate-800/90 shadow-[0_0_30px_rgba(74,222,128,0.12)]' : 'border-slate-700/50 bg-slate-900/60 hover:border-slate-600 hover:bg-slate-800/70'}`} style={{ backdropFilter: 'blur(12px)' }}>
        {isActive && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-gradient-to-b from-transparent via-emerald-400 to-transparent" />}

        <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-950/60 border-b border-slate-700/40">
          <span className="text-lg" aria-hidden="true">{experience.emoji}</span>
          <span className="text-xs font-mono text-slate-400 truncate">{experience.type}</span>
          <span
            className="ml-auto shrink-0 text-xs font-mono px-2.5 py-0.5 rounded-full border whitespace-nowrap"
            style={{ color: experience.accentColor, borderColor: `${experience.accentColor}55`, backgroundColor: `${experience.accentColor}15` }}
          >
            {formatMonthRange(experience.startDate, experience.endDate)}
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <h3 className="text-white font-bold text-lg sm:text-xl leading-tight">{experience.title}</h3>
          <p className="text-slate-300 text-sm font-medium mt-0.5">{experience.company}</p>
          <p className="mt-3 text-xs text-slate-400 font-mono">📍 {experience.location}</p>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed">{experience.summary}</p>

          <ul className="space-y-2.5 my-5">
            {experience.highlights.map((highlight) => (
              <li key={highlight} className="flex items-start gap-2 text-sm text-slate-300 leading-relaxed">
                <span className="text-emerald-400 mt-0.5 shrink-0 font-mono text-xs">▸</span>
                <span>{highlight}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2">
            {experience.tags.map((tag) => (
              <span key={tag} className="text-xs px-2.5 py-1 rounded-md font-mono border border-slate-600/50 bg-slate-800/50 text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300 transition-colors cursor-default">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Experience() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [showTerminal, setShowTerminal] = useState(false)
  const tagCount = new Set(experiences.flatMap((experience) => experience.tags)).size
  const internshipCount = experiences.filter((experience) => experience.type === 'Internship').length

  useEffect(() => {
    const timeout = setTimeout(() => setShowTerminal(true), 300)
    return () => clearTimeout(timeout)
  }, [])

  return (
    <>
      <style>{`
        @keyframes exp-fadeInUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        .exp-fade-in { animation: exp-fadeInUp 0.8s ease both; }
        .exp-fade-in-delayed { animation: exp-fadeInUp 0.8s ease 0.35s both; }
      `}</style>

      <div className="relative overflow-x-hidden">
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-16 sm:pt-24 sm:pb-20">
          <div className="text-center mb-5 exp-fade-in">
            {showTerminal && (
              <div className="inline-flex items-center gap-2 mb-1 px-4 py-2 rounded-full bg-slate-900/80 border border-slate-700/50 text-sm font-mono text-emerald-400">
                <span className="text-slate-500 hidden sm:inline">~/portfolio</span>
                <span className="text-slate-600">$</span>
                <TypingText text="git log --professional-experience" delay={200} speed={35} />
              </div>
            )}
          </div>

          <div className="relative">
            <div className="absolute left-2.5 top-0 bottom-0 w-px bg-gradient-to-b from-emerald-500/60 via-slate-600/30 to-transparent" />
            <div className="space-y-6">
              {experiences.map((experience, index) => (
                <div key={experience.id} className="relative flex">
                  <div className="relative z-10 flex flex-col items-center shrink-0 w-5 mt-[18px]"><GlowDot active={activeIndex === index} /></div>
                  <div className="flex-1 min-w-0 pl-4">
                    <ExperienceCard experience={experience} index={index} isActive={activeIndex === index} onClick={() => setActiveIndex(index)} />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center mt-6">
              <div className="w-5 flex justify-center shrink-0"><div className="w-2 h-2 rounded-full bg-slate-700 border border-slate-600" /></div>
              <span className="text-xs font-mono text-slate-600 ml-4">— more work incoming...</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-10 text-xs font-mono exp-fade-in-delayed">
              {[
                { label: 'entries', value: String(experiences.length), icon: '⬡' },
                { label: 'internships', value: String(internshipCount), icon: '⎇' },
                { label: 'technologies', value: String(tagCount), icon: '◈' },
              ].map((stat) => (
                <div key={stat.label} className="flex items-center gap-1.5 text-slate-400">
                  <span className="text-emerald-500">{stat.icon}</span>
                  <span className="text-white font-bold">{stat.value}</span>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
