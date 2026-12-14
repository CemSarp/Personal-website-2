import { CreateMLCEngine } from '@mlc-ai/web-llm'

const modelId = 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC'
const weights = `https://huggingface.co/mlc-ai/${modelId}/resolve/8e6ec5f417c7d0e1414703ef619b8a24686e3ab0/`
const runtime = 'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/b8abdcc3cf23f1ad9ad72c865377d246961ffdc4/web-llm-models/v0_2_87/base/Qwen2-0.5B-Instruct-q4f32_1_cs1k-webgpu.wasm'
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
          content: 'Choose the one portfolio record that directly answers the question. Use record -1 if no record matches or the question needs a list. Return the record number as JSON. Records:\n'
            + data.records.map((record, index) => `${index}: ${record}`).join('\n'),
        },
        { role: 'user', content: data.question },
      ],
    })
    const content = result.choices[0]?.message.content
    let resultIndex = -1
    try { resultIndex = JSON.parse(content)?.record ?? -1 } catch {}
    self.postMessage({ result: resultIndex })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
