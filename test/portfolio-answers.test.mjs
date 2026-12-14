import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'

test('the portfolio Q&A gives current education and evidence-backed project answers', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false } })
  try {
    const { buildAnswer } = await vite.ssrLoadModule('/src/chatbot/answerBuilder.js')
    const { EVALUATION_SET } = await vite.ssrLoadModule('/src/chatbot/evaluationData.js')
    const cases = [
      ['Where is he studying for his MSc?', ['Artificial Intelligence', 'University of Edinburgh', 'September 2027']],
      ['What was his undergraduate GPA?', ['undergraduate', '3.54/4.00']],
      ['Tell me about the SemEval project.', ['0.761', 'post-competition', 'official-test']],
      ...EVALUATION_SET.map(({ question, mustInclude }) => [question, mustInclude]),
    ]
    for (const [question, expected] of cases) {
      const { answer } = buildAnswer(question)
      for (const excerpt of expected) {
        assert.ok(answer.toLowerCase().includes(excerpt.toLowerCase()), `${question} Expected "${excerpt}" in "${answer}"`)
      }
    }
  } finally {
    await vite.close()
  }
})
