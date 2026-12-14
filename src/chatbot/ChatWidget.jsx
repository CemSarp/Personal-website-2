import { useEffect, useRef, useState } from 'react'
import { ArrowRight, MessageCircle, X } from 'lucide-react'
import { buildAnswer } from './answerBuilder.js'

const suggestions = [
  'What is Cem studying?',
  'Tell me about the SemEval project.',
  'Where did he intern?',
]

export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [exchanges, setExchanges] = useState([])
  const [waiting, setWaiting] = useState(false)
  const [modelState, setModelState] = useState('off')
  const [progress, setProgress] = useState(0)
  const model = useRef(null)
  const launcher = useRef(null)
  const heading = useRef(null)
  const history = useRef(null)

  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight
  }, [exchanges, open])

  useEffect(() => () => model.current?.dispose(), [])

  function close() {
    setOpen(false)
    launcher.current?.focus({ preventScroll: true })
  }

  async function enableModel() {
    setProgress(0)
    setModelState('loading')
    try {
      const { loadLocalModel } = await import('./localModel.js')
      model.current = await loadLocalModel(setProgress)
      setModelState('ready')
    } catch {
      setModelState('failed')
    }
  }

  function stopModel() {
    model.current?.dispose()
    model.current = null
    setModelState('off')
  }

  async function ask(rawQuestion) {
    const question = rawQuestion.trim()
    if (!question || waiting) return

    setInput('')
    const fallback = buildAnswer(question)
    let answer = fallback.answer

    if (model.current) {
      setWaiting(true)
      try {
        answer = await model.current.answer(question, fallback)
      } catch {
        stopModel()
        setModelState('failed')
      } finally {
        setWaiting(false)
      }
    }
    setExchanges((previous) => [...previous, { question, answer }])
  }

  return (
    <div className="portfolio-qa" onKeyDown={(event) => {
      if (event.key === 'Escape' && open) close()
    }}>
      <button ref={launcher} className="button button-primary qa-launcher" type="button"
        aria-expanded={open} aria-controls="portfolio-qa-panel" onClick={() => open ? close() : setOpen(true)}>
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
            <div className="qa-mode">
              {modelState === 'ready' ? (
                <>
                  <p>On-device AI is ready. Your questions stay in this browser.</p>
                  <button className="button button-quiet" type="button" disabled={waiting} onClick={stopModel}>Turn off local AI</button>
                </>
              ) : modelState === 'loading' ? (
                <div role="status">
                  <p>Loading the on-device model…</p>
                  <progress aria-label="On-device model loading" value={progress} max={1} />
                </div>
              ) : (
                <>
                  {modelState === 'failed' && <p role="status">Local AI is unavailable. You can still ask about the portfolio.</p>}
                  {navigator.gpu ? (
                    <>
                      <p>Optional on-device AI · about 210 MB for the first download.</p>
                      <button className="button button-quiet" type="button" onClick={enableModel}>
                        {modelState === 'failed' ? 'Retry local AI' : 'Enable local AI'}
                      </button>
                    </>
                  ) : <p>Ask about my projects, education, or experience.</p>}
                </>
              )}
            </div>
            <div className="qa-suggestions">
              {suggestions.map((question) => (
                <button className="button button-quiet" type="button" key={question} disabled={waiting} onClick={() => ask(question)}>{question}</button>
              ))}
            </div>
            <div role="log" aria-label="Portfolio answers" className="qa-results" ref={history}>
              {exchanges.map(({ question, answer }, index) => (
                <div className="qa-exchange" key={index}>
                  <p><strong>{question}</strong></p>
                  <p>{answer}</p>
                </div>
              ))}
            </div>
            {waiting && <p className="qa-status" role="status">Writing an answer…</p>}
            <form className="qa-form" onSubmit={(event) => { event.preventDefault(); ask(input) }}>
              <label htmlFor="portfolio-question">Your question</label>
              <div>
                <input id="portfolio-question" value={input} onChange={(event) => setInput(event.target.value)} maxLength={300} required />
                <button className="button button-primary" type="submit" disabled={waiting || !input.trim()}>
                  Ask <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>
        </section>
      )}
    </div>
  )
}
