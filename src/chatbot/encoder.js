import { Tokenizer } from '@huggingface/tokenizers'

export const modelBase = 'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/751bff37182d3f1213fa05d7196b954e230abad9/'
export const dimensions = 384

export async function createEncoder({ InferenceSession, Tensor }, readAsset) {
  const [json, config, weights] = await Promise.all([
    readAsset('tokenizer.json'), readAsset('tokenizer_config.json'), readAsset('onnx/model_quantized.onnx'),
  ])
  const tokenizer = new Tokenizer(json, config)
  const session = await InferenceSession.create(weights, { executionProviders: ['wasm'] })
  return async function embed(text) {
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
}
