import { useEffect, useRef, useState } from 'react'
import { ArrowRight, MessageCircle, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buildAnswer } from './answerBuilder.js'

const suggestions = [
  'What is Cem studying?',
  'Tell me about the SemEval project.',
  'Where did he intern?',
]

const preferenceKey = 'portfolio-local-ai'

function shouldPreload() {
  if (!navigator.gpu || navigator.connection?.saveData) return false
  try {
    return localStorage.getItem(preferenceKey) !== 'off'
  } catch {
    return true
  }
}

function rememberPreference(enabled) {
  try {
    localStorage.setItem(preferenceKey, enabled ? 'on' : 'off')
  } catch {
    // The current session still works when browser storage is unavailable.
  }
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [exchanges, setExchanges] = useState([])
  const [waiting, setWaiting] = useState(false)
  const [enabled, setEnabled] = useState(shouldPreload)
  const [modelState, setModelState] = useState(enabled ? 'scheduled' : 'off')
  const [progress, setProgress] = useState(0)
  const model = useRef(null)
  const responding = useRef(false)
  const launcher = useRef(null)
  const heading = useRef(null)
  const history = useRef(null)

  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight
  }, [exchanges, open])

  useEffect(() => {
    if (!enabled) return

    const controller = new AbortController()
    const { signal } = controller
    let cancelIdle = () => {}

    async function prepare() {
      setModelState('loading')
      setProgress(0)
      try {
        const { loadLocalModel } = await import('./localModel.js')
        if (signal.aborted) return
        const loaded = await loadLocalModel(setProgress, signal)
        if (signal.aborted) {
          loaded.dispose()
          return
        }
        model.current = loaded
        setModelState('ready')
      } catch {
        if (!signal.aborted) {
          setModelState('failed')
          setEnabled(false)
        }
      }
    }

    function schedule() {
      if (window.requestIdleCallback) {
        const idle = window.requestIdleCallback(prepare, { timeout: 1500 })
        cancelIdle = () => window.cancelIdleCallback(idle)
      } else {
        const timer = window.setTimeout(prepare, 500)
        cancelIdle = () => window.clearTimeout(timer)
      }
    }

    if (document.readyState === 'complete') schedule()
    else window.addEventListener('load', schedule, { once: true })

    return () => {
      window.removeEventListener('load', schedule)
      cancelIdle()
      controller.abort()
      model.current?.dispose()
      model.current = null
    }
  }, [enabled])

  function close() {
    setOpen(false)
    launcher.current?.focus({ preventScroll: true })
  }

  function toggleModel() {
    setModelState(enabled ? 'off' : 'scheduled')
    rememberPreference(!enabled)
    setEnabled(!enabled)
  }

  async function ask(rawQuestion, suggested = false) {
    const question = rawQuestion.trim()
    if (!question || responding.current) return

    setInput('')
    const activeModel = model.current
    let usedModel = false
    const previousTopic = exchanges.at(-1)?.topic
    let result = buildAnswer(question, previousTopic)

    if (activeModel && !result.blocked && !result.linkRequest && !suggested) {
      responding.current = true
      setWaiting(true)
      try {
        const selection = await activeModel.answer(question, previousTopic, result)
        if (selection) {
          result = selection
          usedModel = selection.usedModel === true
        }
      } catch (error) {
        if (error.name !== 'AbortError' && model.current === activeModel) {
          setModelState('failed')
          setEnabled(false)
        }
      } finally {
        responding.current = false
        setWaiting(false)
      }
    }
    const { answer, links, topic } = result
    setExchanges((previous) => [...previous, { question, answer, links, topic, usedModel }])
  }

  const status = {
    scheduled: 'AI queued',
    loading: `Loading AI · ${Math.round(progress * 100)}%`,
    ready: 'Local AI ready',
    failed: 'Local AI unavailable',
    off: 'Local AI off',
  }[modelState]

  return (
    <div className="portfolio-qa" onKeyDown={(event) => {
      if (event.key === 'Escape' && open) close()
    }}>
      <button ref={launcher} className="button button-primary qa-launcher" type="button"
        aria-expanded={open} aria-controls={open ? 'portfolio-qa-panel' : undefined} onClick={() => open ? close() : setOpen(true)}>
        {open ? <X size={19} aria-hidden="true" /> : <MessageCircle size={19} aria-hidden="true" />}
        Portfolio Q&amp;A
      </button>
      {open && (
        <section className="qa-panel" id="portfolio-qa-panel" role="dialog" aria-labelledby="portfolio-qa-title">
          <header className="qa-heading">
            <h2 ref={heading} id="portfolio-qa-title" tabIndex={-1}>Portfolio Q&amp;A</h2>
            <button className="button button-quiet" type="button" aria-label="Close Q&A" onClick={close}>
              <X size={17} aria-hidden="true" />
            </button>
          </header>
          <div className="qa-content">
            {exchanges.length === 0 && (
              <div className="qa-suggestions">
                {suggestions.map((question) => (
                  <button className="button button-quiet" type="button" key={question} disabled={waiting} onClick={() => ask(question, true)}>{question}</button>
                ))}
              </div>
            )}
            <div role="log" aria-label="Portfolio answers" className="qa-results" ref={history}>
              {exchanges.map(({ question, answer, links, usedModel }, index) => (
                <div className="qa-exchange" key={index}>
                  <p><strong>{question}</strong></p>
                  <p>{answer}</p>
                  {usedModel && <small className="metadata">AI-assisted match</small>}
                  {links?.length > 0 && (
                    <div className="qa-sources">
                      {links.map(({ label, url }) => url.startsWith('/') && !url.endsWith('.pdf')
                        ? <Link className="text-link" key={url} to={url} onClick={close}>{label}</Link>
                        : <a className="text-link" key={url} href={url}>{label}</a>)}
                    </div>
                  )}
                </div>
              ))}
            </div>
            {waiting && <p className="qa-status" role="status">Looking up portfolio evidence…</p>}
            <form className="qa-form" onSubmit={(event) => { event.preventDefault(); ask(input) }}>
              <label htmlFor="portfolio-question">Your question</label>
              <div>
                <input id="portfolio-question" value={input} onChange={(event) => setInput(event.target.value)} maxLength={300} required />
                <button className="button button-primary" type="submit" disabled={waiting || !input.trim()}>
                  Ask <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </form>
            {navigator.gpu && (
              <footer className="qa-mode">
                <span title="Local AI chooses tools and evidence for typed questions. Model files are downloaded once and cached by the browser.">{status}</span>
                <button type="button" onClick={toggleModel}>
                  {enabled ? 'Turn off' : modelState === 'failed' ? 'Retry' : 'Enable'}
                </button>
              </footer>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
