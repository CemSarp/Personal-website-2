import { CreateMLCEngine } from '@mlc-ai/web-llm'

const modelId = 'SmolLM2-360M-Instruct-q4f32_1-MLC'
const weights = `https://huggingface.co/mlc-ai/${modelId}/resolve/1e6b2ca3684e2bc8a6d39eb36e8d6cd51eb12bda/`
const runtime = 'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/b8abdcc3cf23f1ad9ad72c865377d246961ffdc4/web-llm-models/v0_2_87/base/SmolLM2-360M-Instruct-q4f32_1_cs1k-webgpu.wasm'
let engine

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      engine = await CreateMLCEngine(modelId, {
        appConfig: { model_list: [{ model: weights, model_id: modelId, model_lib: runtime }] },
        initProgressCallback: ({ progress }) => self.postMessage({ progress }),
      }, { context_window_size: 2048 })
      self.postMessage({ result: true })
      return
    }

    const result = await engine.chat.completions.create({
      max_tokens: 24,
      temperature: 0,
      response_format: {
        type: 'json_object',
        schema: JSON.stringify({
          type: 'object',
          properties: { record: { type: 'integer', enum: [-1, ...data.records.map((_, index) => index)] } },
          required: ['record'],
          additionalProperties: false,
        }),
      },
      messages: [
        {
          role: 'system',
          content: 'Choose the one portfolio record that directly answers the question. Use record -1 if no record matches or the question needs a list. Return the record number as JSON. Records:\n' + data.records.map((record, index) => `${index}: ${record}`).join('\n'),
        },
        { role: 'user', content: data.question },
      ],
    })
    const content = result.choices[0]?.message.content
    self.postMessage({ result: content ? JSON.parse(content).record : -1 })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
