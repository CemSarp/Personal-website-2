import { InferenceSession, Tensor, env } from 'onnxruntime-web/wasm'
import { Tokenizer } from '@huggingface/tokenizers'
import mjs from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url'
import wasm from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url'

env.wasm.numThreads = 1
env.wasm.wasmPaths = {
  wasm: new URL(wasm, self.location.href).href,
  mjs: new URL(mjs, self.location.href).href,
}

const base = 'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/751bff37182d3f1213fa05d7196b954e230abad9/'
let tokenizer
let session
let index

async function asset(path) {
  const response = await fetch(base + path, { cache: 'force-cache', credentials: 'omit' })
  if (!response.ok) throw new Error('Embedding model unavailable')
  return path.endsWith('.json') ? response.json() : response.arrayBuffer()
}

async function embed(text) {
  const ids = tokenizer.encode(text).ids.slice(0, 256)
  const tensor = values => new Tensor('int64', BigInt64Array.from(values, BigInt), [1, ids.length])
  const outputs = await session.run({
    input_ids: tensor(ids),
    attention_mask: tensor(ids.map(() => 1)),
    token_type_ids: tensor(ids.map(() => 0)),
  })
  // Single unpadded sequences. Normalizing the sum is equivalent to normalizing the mean.
  const hidden = outputs.last_hidden_state
  const vector = new Float32Array(hidden.dims[2])
  for (let i = 0; i < hidden.data.length; i++) vector[i % vector.length] += hidden.data[i]
  const norm = Math.hypot(...vector)
  return vector.map(value => value / norm)
}

// Cache public passages only. The worker URL changes when encoding code changes.
async function loadIndex(passages) {
  let cache
  try {
    cache = await caches.open('portfolio-minilm-v1')
    const saved = await cache.match(self.location.href)
    if (saved) {
      const stored = await saved.json()
      if (JSON.stringify(stored.passages) === JSON.stringify(passages)) {
        return stored.vectors.map(values => Float32Array.from(values))
      }
    }
  } catch {
    // Storage can be unavailable or evicted.
  }

  const vectors = []
  for (const passage of passages) {
    vectors.push(await embed(passage))
    self.postMessage({ progress: vectors.length / passages.length })
  }
  if (cache) {
    const response = Response.json({ passages, vectors: vectors.map(vector => Array.from(vector)) })
    await cache.put(self.location.href, response).catch(() => {})
  }
  return vectors
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      const [json, config, weights] = await Promise.all([
        asset('tokenizer.json'), asset('tokenizer_config.json'), asset('onnx/model_quantized.onnx'),
      ])
      tokenizer = new Tokenizer(json, config)
      session = await InferenceSession.create(weights, { executionProviders: ['wasm'] })
      index = await loadIndex(data.passages)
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
