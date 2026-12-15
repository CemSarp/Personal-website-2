import { InferenceSession, Tensor, env } from 'onnxruntime-web/wasm'
import { createEncoder, modelBase, dimensions } from './encoder.js'
import indexUrl from '../../.vite/portfolio-index.bin?url'
import mjs from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url'
import wasm from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url'

env.wasm.numThreads = 1
env.wasm.wasmPaths = {
  wasm: new URL(wasm, self.location.href).href,
  mjs: new URL(mjs, self.location.href).href,
}

let embed
let index

async function asset(path) {
  const response = await fetch(modelBase + path, { cache: 'force-cache', credentials: 'omit' })
  if (!response.ok) throw new Error('Embedding model unavailable')
  return path.endsWith('.json') ? response.json() : response.arrayBuffer()
}

async function readIndex(count) {
  const response = await fetch(indexUrl)
  if (!response.ok) throw new Error('Search index unavailable')
  const vectors = new Float32Array(await response.arrayBuffer())
  if (vectors.length !== count * dimensions) throw new Error('Invalid search index')
  return Array.from({ length: count }, (_, i) => vectors.subarray(i * dimensions, (i + 1) * dimensions))
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      const [encoder, vectors] = await Promise.all([
        createEncoder({ InferenceSession, Tensor }, asset),
        readIndex(data.count),
      ])
      embed = encoder
      index = vectors
      self.postMessage({ result: true })
      return
    }
    const query = await embed(data.question)
    const scores = index.map(vector => vector.reduce((sum, value, i) => sum + value * query[i], 0))
    self.postMessage({ result: scores })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
