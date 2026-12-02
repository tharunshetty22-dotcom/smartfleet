import { mockAnswer } from './mockAssistant.js';

export const AI_TIMEOUT_MS = 10000;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('AI provider timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// `providers` maps a name to an async function ({ question, facts }) => text.
// Returns { answer, source }: source is 'mock', 'fallback' or the provider name.
export async function askAssistant({
  question,
  facts,
  provider = 'mock',
  providers = {},
  timeoutMs = AI_TIMEOUT_MS,
}) {
  if (provider === 'mock') {
    return { answer: mockAnswer(facts), source: 'mock' };
  }

  const call = providers[provider];
  if (typeof call !== 'function') {
    return { answer: mockAnswer(facts), source: 'fallback' };
  }

  try {
    const text = await withTimeout(call({ question, facts }), timeoutMs);
    if (typeof text !== 'string' || text.trim() === '') {
      throw new Error('Empty answer');
    }
    return { answer: text.trim(), source: provider };
  } catch {
    return { answer: mockAnswer(facts), source: 'fallback' };
  }
}