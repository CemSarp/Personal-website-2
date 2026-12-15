import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import * as ort from 'onnxruntime-web'
import { createEncoder, dimensions, modelBase } from '../src/chatbot/encoder.js'

const cache = 'node_modules/.cache/portfolio/' + modelBase.split('/').at(-2)
await mkdir(cache, { recursive: true })

async function readAsset(path) {
  const file = cache + '/' + path.split('/').at(-1)
  let bytes
  try {
    bytes = await readFile(file)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    const response = await fetch(modelBase + path)
    if (!response.ok) throw new Error(`Cannot download ${path}: ${response.status}`)
    bytes = new Uint8Array(await response.arrayBuffer())
    await writeFile(file, bytes)
  }
  return path.endsWith('.json') ? JSON.parse(new TextDecoder().decode(bytes)) : bytes
}

// Load the same Vite glob imports and record ordering as the browser.
const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, ws: false } })
try {
  const { passageTexts } = await vite.ssrLoadModule('/src/chatbot/semantic.js')
  ort.env.wasm.numThreads = 1
  const embed = await createEncoder(ort, readAsset)
  const index = new Float32Array(passageTexts.length * dimensions)
  for (const [i, text] of passageTexts.entries()) {
    const vector = await embed(text)
    if (vector.length !== dimensions || !vector.every(Number.isFinite)) throw new Error(`Invalid embedding at ${i}`)
    index.set(vector, i * dimensions)
  }
  await mkdir('.vite', { recursive: true })
  await writeFile('.vite/portfolio-index.bin', index)
  console.log(`Indexed ${passageTexts.length} passages (${index.byteLength} bytes)`)
} finally {
  await vite.close()
}
