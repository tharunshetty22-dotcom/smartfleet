import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { groqProvider } from '../services/groqProvider.js';

const facts = { vehicles: { total: 1 }, alertCounts: { overdue: 0, upcoming: 0 }, alerts: [], alertsOmitted: 0 };
const okResponse = (text) => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: text } }] }) });

describe('groqProvider', () => {
  beforeEach(() => {
    vi.stubEnv('GROQ_API_KEY', 'test-key');
    vi.stubEnv('GROQ_MODEL', 'test-model');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('sends the right request and returns the text', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse('Hello'));
    vi.stubGlobal('fetch', fetchMock);
    const signal = new AbortController().signal;
    const text = await groqProvider({ question: 'How many?', facts, signal });
    expect(text).toBe('Hello');
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe('Bearer test-key');
    expect(options.signal).toBe(signal);
    const body = JSON.parse(options.body);
    expect(body.model).toBe('test-model');
    expect(body.reasoning_effort).toBe('low');
    expect(body.messages[1].content).toContain('How many?');
    expect(body.messages[1].content).toContain(JSON.stringify(facts));
  });

  it('throws when Groq answers with an HTTP error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429, json: async () => ({}) }));
    await expect(groqProvider({ question: 'Q', facts })).rejects.toThrow('status 429');
  });

  it('throws when the key is missing and does not call fetch', async () => {
    vi.stubEnv('GROQ_API_KEY', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(groqProvider({ question: 'Q', facts })).rejects.toThrow('not configured');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
