import Anthropic from '@anthropic-ai/sdk';

const TICKER_MAP = {
  BTCUSD: 'BTC-USD (Bitcoin precio USD)',
  ETHUSD: 'ETH-USD (Ethereum precio USD)',
  XRPUSD: 'XRP-USD (XRP precio USD)',
};

export async function analyzeWithAnthropic(prompt, systemPrompt, apiKey, maxTokens = 1600) {
  const client = new Anthropic({ apiKey });
  const msg = await client.messages.create({
    model: 'claude-opus-4-5',
    max_tokens: maxTokens,
    system: systemPrompt || '',
    messages: [{ role: 'user', content: prompt }],
  });
  return {
    model: 'claude-opus-4-5',
    analysis: msg.content[0]?.text || '',
  };
}

export async function fetchPricesWithAnthropic(tickers, apiKey) {
  const client = new Anthropic({ apiKey });

  const tickerList = tickers
    .map(tk => TICKER_MAP[tk.toUpperCase()] || tk.toUpperCase())
    .join(', ');

  const msg = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 1200,
    tools: [{ type: 'web_search_20250305', name: 'web_search' }],
    system: `Eres un asistente que busca precios actuales de activos financieros.
Cuando te pidan precios, búscalos con web_search y devuelve SOLO un objeto JSON válido, sin markdown, sin explicaciones, sin comillas de código.
El JSON debe tener exactamente este formato: {"VOO":605.12,"VXUS":76.80,...}
Usa el ticker exacto tal como se te pida. Para cripto usa BTCUSD, ETHUSD, XRPUSD.
Si no encuentras un precio, usa null para ese ticker.`,
    messages: [{
      role: 'user',
      content: `Busca los precios actuales (cierre o último precio disponible) para: ${tickerList}\n\nResponde ÚNICAMENTE con un JSON. Sin texto adicional.`,
    }],
  });

  let rawText = '';
  for (const block of msg.content) {
    if (block.type === 'text') rawText += block.text;
  }

  const jsonMatch = rawText.trim().match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('No se encontró JSON en la respuesta de precios');
  return JSON.parse(jsonMatch[0]);
}
