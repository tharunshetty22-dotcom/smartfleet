import { mockAnswer } from './mockAssistant.js';

export const AI_TIMEOUT_MS = 10000;

// Calls the provider with an abort signal. If the time runs out, the request
// is cancelled (not just ignored) and the promise rejects.
function callWithTimeout(call, args, ms) {
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error('AI provider timed out'));
    }, ms);
  });
  // Wrapped in a promise so a provider that throws immediately is still caught.
  const attempt = new Promise((resolve) => {
    resolve(call({ ...args, signal: controller.signal }));
  });
  return Promise.race([attempt, timeout]).finally(() => clearTimeout(timer));
}

// `providers` maps a name to an async function ({ question, facts, signal }) => text.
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
    const text = await callWithTimeout(call, { question, facts }, timeoutMs);
    if (typeof text !== 'string' || text.trim() === '') {
      throw new Error('Empty answer');
    }
    return { answer: text.trim(), source: provider };
  } catch {
    return { answer: mockAnswer(facts), source: 'fallback' };
  }
}