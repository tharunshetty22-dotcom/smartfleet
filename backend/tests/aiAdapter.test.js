import { describe, it, expect, vi } from 'vitest';
import { askAssistant } from '../services/aiAdapter.js';
import { MOCK_LABEL } from '../services/mockAssistant.js';

const facts = {
  vehicles: { total: 2, active: 2, inactive: 0, maintenance: 0 },
  alertCounts: { overdue: 0, upcoming: 0 },
  alerts: [],
  alertsOmitted: 0,
};
const question = 'Which vehicle needs service first?';

describe('askAssistant', () => {
  it('cancels the provider request when the timeout is reached', async () => {
    let receivedSignal;
    const result = await askAssistant({ question, facts, provider: 'fake', providers: { fake: ({ signal }) => { receivedSignal = signal; return new Promise(() => {}); } }, timeoutMs: 20 });
    expect(result.source).toBe('fallback');
    expect(receivedSignal.aborted).toBe(true);
  });

  it('returns the mock summary for the mock provider', async () => {
    const result = await askAssistant({ question, facts, provider: 'mock' });
    expect(result.source).toBe('mock');
    expect(result.answer.startsWith(MOCK_LABEL)).toBe(true);
  });

  it('passes the question and facts to a provider and returns its answer', async () => {
    const fake = vi.fn().mockResolvedValue('  KA01AB1234 needs service first.  ');
    const result = await askAssistant({
      question,
      facts,
      provider: 'fake',
      providers: { fake },
    });
    expect(fake).toHaveBeenCalledWith({ question, facts, signal: expect.any(AbortSignal) });
    expect(result).toEqual({ answer: 'KA01AB1234 needs service first.', source: 'fake' });
  });

  it('falls back to the mock summary when the provider fails', async () => {
    const result = await askAssistant({
      question,
      facts,
      provider: 'fake',
      providers: { fake: async () => { throw new Error('network down'); } },
    });
    expect(result.source).toBe('fallback');
    expect(result.answer.startsWith(MOCK_LABEL)).toBe(true);
  });

  it('falls back when the provider is slower than the timeout', async () => {
    const result = await askAssistant({
      question,
      facts,
      provider: 'fake',
      providers: { fake: () => new Promise(() => {}) },
      timeoutMs: 20,
    });
    expect(result.source).toBe('fallback');
  });

  it('falls back when the provider returns an empty answer', async () => {
    const result = await askAssistant({
      question,
      facts,
      provider: 'fake',
      providers: { fake: async () => '   ' },
    });
    expect(result.source).toBe('fallback');
  });

  it('falls back when the provider name is unknown', async () => {
    const result = await askAssistant({ question, facts, provider: 'typo', providers: {} });
    expect(result.source).toBe('fallback');
  });
});

