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
      max_tokens: 160,
      temperature: 0.15,
      messages: [
        {
          role: 'system',
          content: 'Answer questions about Cem Sarp Takım using only the portfolio facts supplied below. Do not add claims, dates, scores or credentials that are missing. If the facts do not answer the question, say so. Answer in one short paragraph.\n\n' + data.facts,
        },
        { role: 'user', content: data.question },
      ],
    })
    self.postMessage({ result: result.choices[0]?.message.content?.trim() })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
