import { z } from 'zod';
import { getDashboard } from '../services/dashboardService.js';
import { buildFleetFacts } from '../services/aiFacts.js';
import { askAssistant } from '../services/aiAdapter.js';
import { groqProvider } from '../services/groqProvider.js';

const askSchema = z.object({
  question: z.string().trim().min(1, 'Question is required').max(500, 'Question is too long'),
});

// Real providers are added here later. Until then only 'mock' works.
const providers = { groq: groqProvider };

export async function askAi(req, res) {
  const parsed = askSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Validation failed',
      details: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }

  const facts = buildFleetFacts(await getDashboard());
  const result = await askAssistant({
    question: parsed.data.question,
    facts,
    provider: process.env.AI_PROVIDER || 'mock',
    providers,
  });
  res.json(result);
}
