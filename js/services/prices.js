import { state }      from '../state.js';
import { getApiKey }   from '../storage/db.js';

/**
 * Llama al backend /api/prices, actualiza state.priceStatus y precios en state.portfolio.
 * Devuelve { updated, failed }.
 */
export async function fetchPrices() {
  const anthropicKey = await getApiKey('anthropic');
  if (!anthropicKey) throw new Error('Sin Anthropic API key');

  const tickers = state.portfolio.map(r => r.ticker);
  tickers.forEach(t => { state.priceStatus[t.toUpperCase()] = 'loading'; });

  const res = await fetch('/api/prices', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ tickers, anthropicKey }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error al obtener precios');

  const prices  = data.prices;
  let updated = 0, failed = 0;

  state.portfolio.forEach(row => {
    const tk    = row.ticker.toUpperCase();
    const price = prices[tk];
    if (price != null && price > 0) {
      row.price            = price;
      state.priceStatus[tk] = 'ok';
      updated++;
    } else {
      state.priceStatus[tk] = 'error';
      failed++;
    }
  });

  return { updated, failed };
}
