import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { portfolioTools, callPortfolioTool } from '../src/chatbot/tools.js'
import { sortNewestFirst } from '../src/content/utils.js'

const headers = { 'Cache-Control': 'no-store' }
const maxBodyBytes = 4096
let collections

async function readCollection(folder, sortField) {
  const directory = join(process.cwd(), 'src', 'content', folder)
  const names = (await readdir(directory)).filter((name) => name.endsWith('.json'))
  const records = await Promise.all(names.map(async (name) => ({
    ...JSON.parse(await readFile(join(directory, name), 'utf8')),
    id: name.slice(0, -5),
  })))
  return sortNewestFirst(records, sortField)
}

function readCollections() {
  collections ??= Promise.all([
    readCollection('projects', 'date'),
    readCollection('experiences', 'startDate'),
  ]).catch((error) => { collections = undefined; throw error })
  return collections
}

async function readArguments(body) {
  const decoder = new TextDecoder()
  let bytes = 0
  let text = ''
  for await (const chunk of body) {
    bytes += chunk.length
    if (bytes > maxBodyBytes) return { tooLarge: true }
    text += decoder.decode(chunk, { stream: true })
  }
  return { payload: JSON.parse(text + decoder.decode()) }
}

function json(value, status = 200, extraHeaders = {}) {
  return Response.json(value, { status, headers: { ...headers, ...extraHeaders } })
}

export default {
  async fetch(request) {
    if (request.method === 'GET') return json({ tools: portfolioTools })
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, { Allow: 'GET, POST' })
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) {
      return json({ error: 'Use an application/json body.' }, 415)
    }

    let payload
    try {
      const read = await readArguments(request.body)
      if (read.tooLarge) return json({ error: 'Tool call is too large.' }, 413)
      payload = read.payload
    } catch {
      return json({ error: 'Invalid JSON body.' }, 400)
    }

    const { name, arguments: args } = payload ?? {}
    try {
      const [projects, experiences] = await readCollections()
      const result = callPortfolioTool(name, args, { projects, experiences })
      if (result === undefined) return json({ error: 'Unknown tool or invalid arguments.' }, 400)
      if (result === null) return json({ error: 'Portfolio record not found.' }, 404)
      return json({ result })
    } catch {
      return json({ error: 'Portfolio data is temporarily unavailable.' }, 503)
    }
  },
}
