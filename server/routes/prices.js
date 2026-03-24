import { Router } from 'express';
import { fetchPricesWithAnthropic } from '../services/anthropicService.js';

const router = Router();

// POST /api/prices
router.post('/', async (req, res) => {
  try {
    const { tickers, anthropicKey } = req.body;
    if (!anthropicKey) return res.status(400).json({ error: 'Anthropic API key requerida' });
    if (!Array.isArray(tickers) || tickers.length === 0)
      return res.status(400).json({ error: 'tickers debe ser un array no vacío' });

    const prices = await fetchPricesWithAnthropic(tickers, anthropicKey);
    res.json({ prices });
  } catch (err) {
    console.error('[prices]', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
