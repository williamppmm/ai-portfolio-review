import { state }              from '../state.js';
import { getApiKey }           from '../storage/db.js';
import { dbGetAll, STORE }     from '../storage/db.js';
import { calc, groupPortfolio } from '../portfolio/calculations.js';
import { fmt }                  from '../utils/format.js';

function getSystemPrompt() {
  return `Eres un analista de portafolios de inversión para William, un estudiante autodidacta de software en Cali, Colombia.
Su portafolio usa una estrategia core-satellite: ETFs de bajo costo como núcleo (VOO, VXUS, BND) y posiciones satélite en acciones individuales, oro y cripto.
Es un inversor de largo plazo (10+ años), riesgo moderado-alto, invierte en USD desde Colombia.

Genera análisis semanales estructurados en markdown: técnicos, directos, con el "por qué" detrás de cada señal.
Usa tablas cuando muestres comparativas. Sé conciso pero preciso. Máximo 650 palabras.`;
}

// Detecta cambios estructurales entre dos snapshots
export function detectChanges(snapshotA, snapshotB) {
  if (!snapshotA || !snapshotB) return [];
  const changes = [];
  const pA = snapshotA.portfolio || [];
  const pB = snapshotB.portfolio || [];

  pA.forEach(r => {
    if (!pB.find(p => p.ticker === r.ticker))
      changes.push(`✦ **${r.ticker}** entró al portafolio`);
  });
  pB.forEach(r => {
    if (!pA.find(p => p.ticker === r.ticker))
      changes.push(`✦ **${r.ticker}** fue eliminado`);
  });
  pA.forEach(r => {
    const old = pB.find(p => p.ticker === r.ticker);
    if (old && old.units > 0 && Math.abs(r.units - old.units) / old.units > 0.01) {
      const d = r.units - old.units;
      changes.push(`✦ **${r.ticker}** ${d > 0 ? 'compra' : 'venta'}: ${d > 0 ? '+' : ''}${d.toFixed(4)} units`);
    }
  });
  return changes;
}

export async function buildPrompt() {
  const comp    = calc(state.portfolio);
  const tot     = comp.reduce((s, r) => s + r.value, 0);
  const now     = new Date();
  const dateStr = now.toLocaleDateString('es-CO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const notes   = document.getElementById('notes').value.trim();
  const todayKey = now.toISOString().split('T')[0];

  // Tabla portafolio actual
  let ptable = `| Ticker | Clase | Precio | Valor USD | % |\n|--------|-------|--------|-----------|---|\n`;
  comp.forEach(r => {
    ptable += `| \`${r.ticker}\` | ${r.clase} | $${(+r.price).toFixed(2)} | ${fmt(r.value)} | ${r.pct.toFixed(2)}% |\n`;
  });

  // Historial completo de DB
  const allSnaps = await dbGetAll(STORE);
  allSnaps.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const history = allSnaps.filter(s => s.dateKey !== todayKey);

  // Semana anterior detallada
  let prevSection = '*(Primera semana registrada — sin historial previo)*';
  if (history.length > 0) {
    const prev = history[0];
    const pc   = calc(prev.portfolio);
    const pt   = pc.reduce((s, r) => s + r.value, 0);
    const weekDelta = ((tot - pt) / pt * 100);

    prevSection  = `**${prev.dateKey}** | Total: ${fmt(pt)} | Δ semana: **${weekDelta >= 0 ? '+' : ''}${weekDelta.toFixed(2)}%**\n\n`;
    prevSection += `| Ticker | Precio ant. | Valor ant. | % ant. | Δ precio | Δ valor |\n`;
    prevSection += `|--------|------------|-----------|--------|----------|--------|\n`;
    pc.forEach(pr => {
      const cur = comp.find(c => c.ticker === pr.ticker);
      let dp = '—', dv = '—';
      if (cur) {
        const dpct = ((+cur.price - +pr.price) / +pr.price * 100);
        const dvpct = ((cur.value - pr.value) / pr.value * 100);
        dp = (dpct >= 0 ? '+' : '') + dpct.toFixed(2) + '%';
        dv = (dvpct >= 0 ? '+' : '') + dvpct.toFixed(2) + '%';
      }
      prevSection += `| \`${pr.ticker}\` | $${(+pr.price).toFixed(2)} | ${fmt(pr.value)} | ${pr.pct.toFixed(2)}% | ${dp} | ${dv} |\n`;
    });
    comp.filter(c => !pc.find(p => p.ticker === c.ticker)).forEach(nr => {
      prevSection += `| \`${nr.ticker}\` | *(nuevo)* | — | — | — | — |\n`;
    });
    if (prev.notes?.trim()) {
      prevSection += `\n> **Notas semana anterior:** ${prev.notes.trim()}`;
    }
  }

  // Historial compacto (últimas 8 semanas)
  let histSection = '';
  if (history.length > 1) {
    const sliced = history.slice(1, 9);
    histSection  = `\n### Historial compacto (${sliced.length} semanas previas)\n`;
    histSection += `| Semana | Total | Δ vs ant. | Cambios estructurales | Notas |\n`;
    histSection += `|--------|-------|-----------|----------------------|-------|\n`;

    sliced.forEach((snap, i) => {
      const nextSnap = i + 1 < sliced.length ? sliced[i + 1] : null;
      const st = snap.portfolio.reduce((s, r) => s + (+r.units || 0) * (+r.price || 0), 0);
      let delt = '—';
      if (nextSnap) {
        const nt = nextSnap.portfolio.reduce((s, r) => s + (+r.units || 0) * (+r.price || 0), 0);
        if (nt > 0) { const d = ((st - nt) / nt * 100); delt = (d >= 0 ? '+' : '') + d.toFixed(1) + '%'; }
      }
      const changes   = nextSnap ? detectChanges({ portfolio: snap.portfolio }, { portfolio: nextSnap.portfolio }) : [];
      const changeStr = changes.length ? changes.join(', ') : 'Sin cambios';
      const noteStr   = snap.notes ? snap.notes.slice(0, 60).replace(/\n/g, ' ') + (snap.notes.length > 60 ? '…' : '') : '—';
      histSection += `| ${snap.dateKey} | ${fmt(st)} | ${delt} | ${changeStr} | ${noteStr} |\n`;
    });
  }

  // Targets y desviaciones
  const tgtStr  = state.targets.map(t => `${t.grupo}: **${t.pct}%**`).join(' · ');
  const gActual = groupPortfolio(comp);
  let desvTable = `| Grupo | Actual | Target | Desvío |\n|-------|--------|--------|--------|\n`;
  state.targets.forEach(t => {
    const act = gActual[t.grupo] || 0;
    const dev = act - t.pct;
    desvTable += `| ${t.grupo} | ${act.toFixed(1)}% | ${t.pct}% | ${dev >= 0 ? '+' : ''}${dev.toFixed(1)}% |\n`;
  });

  return `## Análisis semanal — ${dateStr}

### Portafolio actual
**Total esta semana:** ${fmt(tot)}

${ptable}

### Comparativa semana anterior
${prevSection}
${histSection}

### Targets de asignación
${tgtStr}

### Desviación actual vs targets
${desvTable}

### Notas / Contexto de William esta semana
${notes || '*(Sin notas adicionales esta semana)*'}

---

Genera el análisis con estas secciones:

## 1. Resumen ejecutivo
(3 líneas — estado general, evolución reciente, tono)

## 2. Movimientos de la semana
(Δ precio y valor por ticker, entradas/salidas vs semana anterior)

## 3. Perspectiva histórica
(solo si hay ≥2 semanas — tendencias, decisiones pasadas y su resultado)

## 4. Desviación vs targets
(tabla: grupo | actual | target | desvío | señal 🔴🟡🟢)

## 5. Señales de acción
(qué hacer, por qué, monto aproximado — priorizado de más a menos urgente)

## 6. Pregunta estratégica de la semana
(una reflexión para William basada en historial y contexto)

Máximo 650 palabras. Usa \`código\` para tickers. Sé directo y técnico.`;
}

/**
 * Llama al backend /api/analyze/compare (Anthropic + OpenAI + consenso en paralelo).
 * Devuelve { anthropic, openai, consensus, meta }.
 */
export async function generateDualAnalysis() {
  const [anthropicKey, openaiKey] = await Promise.all([
    getApiKey('anthropic'),
    getApiKey('openai'),
  ]);
  if (!anthropicKey) throw new Error('Sin Anthropic API key. Configura las keys en ⚙ API Keys.');
  if (!openaiKey)    throw new Error('Sin OpenAI API key. Configura las keys en ⚙ API Keys.');

  const prompt     = await buildPrompt();
  const systemPrompt = getSystemPrompt();

  const res = await fetch('/api/analyze/compare', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ prompt, systemPrompt, anthropicKey, openaiKey }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error del servidor');
  return data;
}

/**
 * Llama solo al modelo indicado ('anthropic' | 'openai').
 */
export async function generateSingleAnalysis(provider) {
  const key        = await getApiKey(provider);
  const endpoint   = provider === 'anthropic' ? '/api/analyze/anthropic' : '/api/analyze/openai';
  const keyField   = provider === 'anthropic' ? 'anthropicKey' : 'openaiKey';

  if (!key) throw new Error(`Sin ${provider} API key. Configura en ⚙ API Keys.`);

  const prompt     = await buildPrompt();
  const systemPrompt = getSystemPrompt();

  const res = await fetch(endpoint, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ prompt, systemPrompt, [keyField]: key }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error del servidor');
  return data;
}
