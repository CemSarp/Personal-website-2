import { selectPortfolioAnswer } from './answerBuilder.js'

function send(worker, message, milliseconds, onProgress, signal) {
  return new Promise((resolve, reject) => {
    function settle(callback, value) {
      clearTimeout(timeout)
      signal?.removeEventListener('abort', abort)
      worker.onmessage = null
      worker.onerror = null
      callback(value)
    }

    const abort = () => settle(reject, signal.reason)
    const timeout = setTimeout(() => settle(reject, new Error('The local model took too long.')), milliseconds)
    worker.onmessage = ({ data }) => {
      if (data.progress !== undefined) onProgress?.(data.progress)
      else if (data.error !== undefined) settle(reject, new Error(data.error))
      else settle(resolve, data.result)
    }
    worker.onerror = (event) => settle(reject, new Error(event.message))
    if (signal?.aborted) return abort()
    signal?.addEventListener('abort', abort, { once: true })
    worker.postMessage(message)
  })
}

export async function loadLocalModel(onProgress, signal) {
  const worker = new Worker(new URL('./model.worker.js', import.meta.url), { type: 'module' })
  try {
    await send(worker, { type: 'load' }, 120_000, onProgress, signal)

    return {
      answer(question) {
        return selectPortfolioAnswer(question, (records) => send(worker, {
          type: 'select',
          question,
          records: records.map(({ text }) => text.slice(0, 260)),
        }, 15_000))
      },
      dispose() { worker.terminate() },
    }
  } catch (error) {
    worker.terminate()
    throw error
  }
}
