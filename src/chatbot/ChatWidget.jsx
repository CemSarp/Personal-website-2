import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { buildAnswer } from './answerBuilder.js'

const suggestions = [
  'What is Cem studying?',
  'Tell me about the SemEval project.',
  'Where did he intern?',
]

export default function ChatWidget() {
  const [input, setInput] = useState('')
  const [exchanges, setExchanges] = useState([])
  const history = useRef(null)

  useEffect(() => {
    if (exchanges.length && history.current) history.current.scrollTop = history.current.scrollHeight
  }, [exchanges])

  function ask(rawQuestion) {
    const question = rawQuestion.trim()
    if (!question) return

    setExchanges((previous) => [...previous, { question, answer: buildAnswer(question).answer }])
    setInput('')
  }

  return (
    <details className="portfolio-qa">
      <summary>Portfolio Q&amp;A <ChevronDown size={18} aria-hidden="true" /></summary>
      <div className="qa-content">
        <div className="qa-suggestions">
          {suggestions.map((question) => (
            <button className="button button-quiet" type="button" key={question} onClick={() => ask(question)}>{question}</button>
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
        <form className="qa-form" onSubmit={(event) => { event.preventDefault(); ask(input) }}>
          <label htmlFor="portfolio-question">Ask about my portfolio</label>
          <div>
            <input id="portfolio-question" value={input} onChange={(event) => setInput(event.target.value)} maxLength={300} required />
            <button className="button button-primary" type="submit" disabled={!input.trim()}>
              Ask <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </details>
  )
}
