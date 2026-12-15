import { useEffect, useRef, useState } from 'react'
import { ArrowRight, MessageCircle, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buildAnswer } from './answerBuilder.js'

const suggestions = [
  'What is Cem studying?',
  'Tell me about the SemEval project.',
  'Where did he intern?',
]

const searchPreference = 'portfolio-auto-semantic'

function initialMode() {
  try {
    if (localStorage.getItem(searchPreference) === 'off') return null
  } catch {
    // Private browsing may disable storage.
  }
  return 'semantic'
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [exchanges, setExchanges] = useState([])
  const [waiting, setWaiting] = useState(false)
  const [mode, setMode] = useState(initialMode)
  const [modelState, setModelState] = useState(mode ? 'loading' : 'off')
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
    if (!mode) return
    const controller = new AbortController()
    const { signal } = controller
    async function prepare() {
      try {
        const { loadSemanticSearch, loadLocalModel } = await import('./localModel.js')
        if (signal.aborted) return
        const load = mode === 'semantic' ? loadSemanticSearch : loadLocalModel
        const loaded = await load(setProgress, signal)
        if (signal.aborted) {
          loaded.dispose()
          return
        }
        model.current = loaded
        setModelState('ready')
      } catch {
        if (!signal.aborted) {
          setModelState('failed')
          setMode(null)
        }
      }
    }
    if (document.readyState === 'complete') prepare()
    else window.addEventListener('load', prepare, { once: true })
    return () => {
      window.removeEventListener('load', prepare)
      controller.abort()
      model.current?.dispose()
      model.current = null
    }
  }, [mode])

  function close() {
    setOpen(false)
    launcher.current?.focus({ preventScroll: true })
  }

  function changeMode(next) {
    try {
      if (!next) localStorage.setItem(searchPreference, 'off')
      if (next === 'semantic') localStorage.removeItem(searchPreference)
    } catch {
      // The selection still applies to the current page.
    }
    setProgress(0)
    setModelState(next ? 'loading' : 'off')
    setMode(next)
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
          setMode(null)
        }
      } finally {
        responding.current = false
        setWaiting(false)
      }
    }
    const { answer, links, topic } = result
    setExchanges((previous) => [...previous, { question, answer, links, topic, usedModel }])
  }

  const modeName = mode === 'semantic' ? 'Semantic search' : 'Local AI'
  const status = progress ? `Loading ${modeName} · ${Math.round(progress * 100)}%` : `Loading ${modeName}…`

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
            <footer className="qa-mode">
              {mode ? (
                <>
                  <span role="status">{modelState === 'ready' ? `${modeName} ready` : status}</span>
                  <button type="button" onClick={() => changeMode(null)}>Turn off</button>
                </>
              ) : (
                <>
                  <span>{modelState === 'failed' ? 'Try again' : 'Optional downloads'}</span>
                  <button type="button" onClick={() => changeMode('semantic')}>Semantic search · ~35 MB</button>
                  {navigator.gpu && <button type="button" onClick={() => changeMode('qwen')}>Qwen · ~437 MB</button>}
                </>
              )}
            </footer>
          </div>
        </section>
      )}
    </div>
  )
}
