import { InferenceSession, Tensor, env } from 'onnxruntime-web/wasm'
import { createEncoder, dimensions } from './encoder.js'
import tokenizerUrl from '../../.vite/tokenizer.json?url&no-inline'
import config from '../../.vite/tokenizer_config.json'
import modelUrl from '../../.vite/model_quantized.onnx?url'
import indexUrl from '../../.vite/portfolio-index.bin?url'
import mjs from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url'
import wasm from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url'

env.wasm.numThreads = 1
env.wasm.wasmPaths = { mjs: new URL(mjs, self.location.href).href }

let embed
let index

async function asset(url, json = false) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Search asset unavailable')
  return json ? response.json() : response.arrayBuffer()
}

async function loadEncoder() {
  // Start the runtime transfer alongside the weights instead of waiting for session creation.
  const [json, weights, runtime] = await Promise.all([
    asset(tokenizerUrl, true), asset(modelUrl), asset(wasm),
  ])
  env.wasm.wasmBinary = new Uint8Array(runtime)
  return createEncoder({ InferenceSession, Tensor }, { json, config, weights })
}

async function readIndex(count) {
  const vectors = new Float32Array(await asset(indexUrl))
  if (vectors.length !== count * dimensions) throw new Error('Invalid search index')
  return Array.from({ length: count }, (_, i) => vectors.subarray(i * dimensions, (i + 1) * dimensions))
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      const [encoder, vectors] = await Promise.all([
        loadEncoder(),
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
