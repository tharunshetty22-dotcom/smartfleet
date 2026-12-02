const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'

const SYSTEM_PROMPT = 'You are a fleet assistant. Answer only from the facts given. Be brief. If the facts do not contain the answer, say so.'

export async function groqProvider({ question, facts, signal }) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL;
  if (!apiKey || !model) throw new Error('Groq is not configured');
  const response = await fetch(GROQ_URL, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: 'Facts: ' + JSON.stringify(facts) + '\nQuestion: ' + question },
      ],
      reasoning_effort: 'low',
      max_completion_tokens: 1500,
    }),
  });
  if (!response.ok) throw new Error('Groq request failed with status ' + response.status);
  const data = await response.json();
  return data.choices?.[0]?.message?.content;
}
