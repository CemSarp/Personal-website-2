function send(worker, message, milliseconds, signal) {
  return new Promise((resolve, reject) => {
    function settle(callback, value) {
      clearTimeout(timeout)
      signal?.removeEventListener('abort', abort)
      worker.onmessage = null
      worker.onerror = null
      worker.onmessageerror = null
      callback(value)
    }

    const abort = () => settle(reject, signal.reason)
    const timeout = setTimeout(() => settle(reject, new Error('The local model took too long.')), milliseconds)
    worker.onmessage = ({ data }) => {
      if (data.error !== undefined) settle(reject, new Error(data.error))
      else settle(resolve, data.result)
    }
    worker.onerror = (event) => settle(reject, new Error(event.message))
    worker.onmessageerror = () => settle(reject, new Error('Could not read the local model response.'))
    if (signal?.aborted) return abort()
    signal?.addEventListener('abort', abort, { once: true })
    try { worker.postMessage(message) } catch (error) { settle(reject, error) }
  })
}

export async function loadSemanticSearch(signal) {
  const { passageTexts, semanticAnswer } = await import('./semantic.js')
  const worker = new Worker(new URL('./embedding.worker.js', import.meta.url), { type: 'module' })
  try {
    await send(worker, { type: 'load', count: passageTexts.length }, 120_000, signal)
    return {
      answer(question, previousTopic, fallback) {
        return semanticAnswer(question, previousTopic, fallback, corrected =>
          send(worker, { type: 'search', question: corrected }, 8000, signal))
      },
      dispose() { worker.terminate() },
    }
  } catch (error) {
    worker.terminate()
    throw error
  }
}
