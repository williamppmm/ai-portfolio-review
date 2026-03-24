import OpenAI from 'openai';

export async function analyzeWithOpenAI(prompt, systemPrompt, apiKey, maxTokens = 1600) {
  const client = new OpenAI({ apiKey });
  const completion = await client.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: maxTokens,
    messages: [
      { role: 'system', content: systemPrompt || '' },
      { role: 'user', content: prompt },
    ],
  });
  return {
    model: 'gpt-4o',
    analysis: completion.choices[0]?.message?.content || '',
  };
}
