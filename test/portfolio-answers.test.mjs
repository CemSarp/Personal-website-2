import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'

test('the portfolio Q&A gives current education and evidence-backed project answers', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false } })
  try {
    const { buildAnswer, selectPortfolioAnswer } = await vite.ssrLoadModule('/src/chatbot/answerBuilder.js')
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

    const semeval = buildAnswer('Tell me about the SemEval project.')
    assert.equal(semeval.grounded, true)
    assert.deepEqual(semeval.sources, ['Project · SemEval Task 5'])
    assert.match(semeval.answer, /QuadPool/)
    assert.doesNotMatch(semeval.answer, /University of Edinburgh|SemEval Task [1234]\b/)

    const internship = buildAnswer('what did he do at Aselsan detailed')
    assert.equal(internship.grounded, true)
    assert.deepEqual(internship.sources, ['Experience · ASELSAN'])
    assert.equal((internship.answer.match(/ASELSAN/g) ?? []).length, 1)
    assert.match(internship.answer, /OWL-V2 and Florence-2.*YOLO/)
    assert.match(internship.answer, /15% in internal trials/)

    const question = 'How could someone submit Slurm jobs and see the queue?'
    const selected = await selectPortfolioAnswer(question, (options) =>
      options.findIndex(({ title }) => title.includes('ICF Control Center')))
    assert.match(selected, /ICF Control Center/)
    assert.equal(await selectPortfolioAnswer(question, () => 999), null)
    assert.equal(await selectPortfolioAnswer(question, () => 'University of Edinburgh ran SemEval'), null)
  } finally {
    await vite.close()
  }
})
