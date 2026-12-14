import { CreateMLCEngine } from '@mlc-ai/web-llm'

const modelId = 'Qwen3.5-0.8B-q4f32_1-MLC'
let engine

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      engine = await CreateMLCEngine(modelId, {
        initProgressCallback: ({ progress }) => self.postMessage({ progress }),
      }, { context_window_size: 2048 })
      self.postMessage({ result: true })
      return
    }

    const planning = data.type === 'plan'
    const allowed = planning ? Object.keys(data.tools) : data.records.map(({ id }) => id)
    const instruction = planning
      ? 'Choose portfolio tools whose descriptions cover the user question. Select both tools for a compound question if needed.'
      : 'Select evidence IDs that directly answer the question. Use the minimum evidence necessary and include separate records for every requested comparison.'
    const options = planning
      ? Object.entries(data.tools).map(([id, text]) => `${id}: ${text}`).join('\n')
      : data.records.map(({ id, text }) => `${id}: ${text}`).join('\n')
    const fields = planning ? ['first', 'second'] : ['first', 'second', 'third']
    const pick = { type: 'string', enum: ['none', ...allowed] }
    const result = await engine.chat.completions.create({
      max_tokens: 100,
      temperature: 0,
      extra_body: { enable_thinking: false },
      response_format: {
        type: 'json_object',
        schema: JSON.stringify({
          type: 'object',
          properties: Object.fromEntries(fields.map(key => [key, pick])),
          required: fields,
          additionalProperties: false,
        }),
      },
      messages: [
        { role: 'system', content: instruction + ' Choose IDs from the list. Use none only for an empty slot or if unsupported. Prefer one correct choice over unrelated choices.\n' + options },
        { role: 'user', content: data.previousTopic ? `Previous portfolio topic: ${data.previousTopic}\nQuestion: ${data.question}` : data.question },
      ],
    })
    let ids = null
    try {
      // WebLLM includes an empty thinking block in Qwen's response even with thinking disabled.
      const content = result.choices[0]?.message.content?.replace(/^<think>\s*<\/think>\s*/, '')
      const response = JSON.parse(content)
      ids = fields.map(key => response[key]).filter(id => id !== 'none')
    } catch {}
    self.postMessage({ result: ids })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
