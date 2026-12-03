import { request } from './apiClient'

export const askAssistant = (question) =>
  request('/api/ai/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  })
