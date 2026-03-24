import { Router } from 'express';
import { analyzeWithAnthropic } from '../services/anthropicService.js';
import { analyzeWithOpenAI } from '../services/openaiService.js';

const router = Router();

function getSystemPrompt() {
  return `Eres un analista de portafolios de inversión para William, un estudiante autodidacta de software en Cali, Colombia.
Su portafolio usa una estrategia core-satellite: ETFs de bajo costo como núcleo (VOO, VXUS, BND) y posiciones satélite en acciones individuales, oro y cripto.
Es un inversor de largo plazo (10+ años), riesgo moderado-alto, invierte en USD desde Colombia.

Genera análisis semanales estructurados en markdown: técnicos, directos, con el "por qué" detrás de cada señal.
Usa tablas cuando muestres comparativas. Sé conciso pero preciso. Máximo 650 palabras.`;
}

function buildConsensusPrompt(anthropicAnalysis, openaiAnalysis) {
  return `Se generaron dos análisis independientes del mismo portafolio con exactamente los mismos datos de entrada.

## Análisis Anthropic (Claude Opus)
${anthropicAnalysis || '*(No disponible)*'}

---

## Análisis OpenAI (GPT-4o)
${openaiAnalysis || '*(No disponible)*'}

---

Genera un **análisis de consenso y divergencias** en markdown con estas secciones:

## ✅ Puntos de consenso
(Señales donde AMBOS modelos coinciden — estas tienen mayor peso decisional)

## ⚡ Puntos de divergencia
(Donde difieren — evalúa cuál tiene fundamento más sólido y por qué)

## 🎯 Señal de acción consolidada
(Qué hacer esta semana basado en el consenso, ordenado por urgencia, con \`ticker\`)

## 📊 Perspectiva combinada
(Síntesis de 2-3 líneas sobre el estado del portafolio, integrando ambas visiones)

Sé conciso. Máximo 400 palabras. Usa \`código\` para tickers.`;
}

// POST /api/analyze/anthropic
router.post('/anthropic', async (req, res) => {
  try {
    const { prompt, systemPrompt, anthropicKey } = req.body;
    if (!anthropicKey) return res.status(400).json({ error: 'Anthropic API key requerida' });
    if (!prompt) return res.status(400).json({ error: 'prompt requerido' });

    const result = await analyzeWithAnthropic(prompt, systemPrompt || getSystemPrompt(), anthropicKey);
    res.json(result);
  } catch (err) {
    console.error('[anthropic]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/analyze/openai
router.post('/openai', async (req, res) => {
  try {
    const { prompt, systemPrompt, openaiKey } = req.body;
    if (!openaiKey) return res.status(400).json({ error: 'OpenAI API key requerida' });
    if (!prompt) return res.status(400).json({ error: 'prompt requerido' });

    const result = await analyzeWithOpenAI(prompt, systemPrompt || getSystemPrompt(), openaiKey);
    res.json(result);
  } catch (err) {
    console.error('[openai]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/analyze/compare  — corre ambos en paralelo + genera consenso
router.post('/compare', async (req, res) => {
  try {
    const { prompt, systemPrompt, anthropicKey, openaiKey } = req.body;
    if (!prompt) return res.status(400).json({ error: 'prompt requerido' });

    const sysPrompt = systemPrompt || getSystemPrompt();

    // Llamadas en paralelo
    const [anthropicResult, openaiResult] = await Promise.allSettled([
      anthropicKey
        ? analyzeWithAnthropic(prompt, sysPrompt, anthropicKey)
        : Promise.reject(new Error('Sin clave Anthropic')),
      openaiKey
        ? analyzeWithOpenAI(prompt, sysPrompt, openaiKey)
        : Promise.reject(new Error('Sin clave OpenAI')),
    ]);

    const anthropicData = anthropicResult.status === 'fulfilled'
      ? anthropicResult.value
      : { model: 'claude-opus-4-5', analysis: '', error: anthropicResult.reason.message };

    const openaiData = openaiResult.status === 'fulfilled'
      ? openaiResult.value
      : { model: 'gpt-4o', analysis: '', error: openaiResult.reason.message };

    // Consenso — solo si al menos un análisis tiene contenido
    let consensusData = { model: 'claude-opus-4-5', analysis: '' };
    const hasContent = anthropicData.analysis || openaiData.analysis;

    if (anthropicKey && hasContent) {
      try {
        const consensusPrompt = buildConsensusPrompt(anthropicData.analysis, openaiData.analysis);
        consensusData = await analyzeWithAnthropic(consensusPrompt, '', anthropicKey, 900);
      } catch (cerr) {
        consensusData = { model: 'claude-opus-4-5', analysis: '', error: cerr.message };
      }
    }

    res.json({
      anthropic: anthropicData,
      openai: openaiData,
      consensus: consensusData,
      meta: { generatedAt: new Date().toISOString() },
    });
  } catch (err) {
    console.error('[compare]', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
