import { useState } from 'react'
import { askAssistant } from '../services/aiApi.js'

const SOURCE_LABELS = {
  mock: 'Mock (not from an AI model)',
  fallback: 'Fallback summary (AI unavailable)',
}

export default function AssistantBox() {
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const text = question.trim()
    if (!text || loading) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      setResult(await askAssistant(text))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section aria-label={'AI assistant'}>
      <h2>Ask the assistant</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor={'ai-question'}>Your question</label>
        <input
          id={'ai-question'}
          type={'text'}
          maxLength={500}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type={'submit'} disabled={loading}>
          {loading ? 'Asking...' : 'Ask'}
        </button>
      </form>
      {error && <p role={'alert'}>Could not get an answer: {error}</p>}
      {result && (
        <div>
          <p>{result.answer}</p>
          <p>Source: {SOURCE_LABELS[result.source] ?? result.source}</p>
        </div>
      )}
    </section>
  )
}
