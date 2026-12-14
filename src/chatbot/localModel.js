import { retrieveRelevantContext } from './retrieval.js'

function send(worker, message, milliseconds, onProgress) {
  return new Promise((resolve, reject) => {
    function settle(callback, value) {
      clearTimeout(timeout)
      worker.onmessage = null
      worker.onerror = null
      callback(value)
    }

    const timeout = setTimeout(() => settle(reject, new Error('The local model took too long.')), milliseconds)
    worker.onmessage = ({ data }) => {
      if (data.progress !== undefined) onProgress?.(data.progress)
      else if (data.error !== undefined) settle(reject, new Error(data.error))
      else settle(resolve, data.result)
    }
    worker.onerror = (event) => settle(reject, new Error(event.message))
    worker.postMessage(message)
  })
}

export async function loadLocalModel(onProgress) {
  const worker = new Worker(new URL('./model.worker.js', import.meta.url), { type: 'module' })
  try {
    await send(worker, { type: 'load' }, 120_000, onProgress)

    return {
      async answer(question, fallback) {
        const facts = retrieveRelevantContext(question, 4)
          .filter(({ score }) => score >= 17)
          .map(({ title, text }) => `${title}: ${text}`)

        if (fallback.confidence >= 0.35) facts.unshift(fallback.answer)
        if (!facts.length) return fallback.answer

        const answer = await send(worker, { type: 'answer', question, facts: facts.join('\n').slice(0, 3200) }, 30_000)
        return answer || fallback.answer
      },
      dispose() { worker.terminate() },
    }
  } catch (error) {
    worker.terminate()
    throw error
  }
}
