import { state }                  from '../state.js';
import { calc }                    from '../portfolio/calculations.js';
import { dbPut, dbGetAll, dbClearStore, STORE } from '../storage/db.js';
import { fmt }                     from '../utils/format.js';
import { updateWeekBadge }         from '../utils/dates.js';
import { showAnalysis }            from './analysisBox.js';

export async function saveSnapshot() {
  const now     = new Date();
  const dateKey = now.toISOString().split('T')[0];
  const comp    = calc(state.portfolio);
  const tot     = comp.reduce((s, r) => s + r.value, 0);

  const snap = {
    dateKey,
    dateLabel: now.toLocaleDateString('es-CO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    total:     tot,
    portfolio: state.portfolio.map(r => ({ ...r })),
    targets:   state.targets.map(t => ({ ...t })),
    notes:     document.getElementById('notes').value,
    analysis:  state.lastAnalysis,
    savedAt:   now.toISOString(),
  };

  await dbPut(STORE, snap);
  state.prevSnap = snap;
  await renderHistory();
}

export async function renderHistory() {
  const all = await dbGetAll(STORE);
  all.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  const grid = document.getElementById('history-grid');

  if (!all.length) {
    grid.innerHTML = '<div style="color:var(--text3);font-family:\'DM Mono\',monospace;font-size:12px;padding:8px 0">Aún no hay semanas guardadas.</div>';
    return;
  }

  grid.innerHTML = '';
  all.forEach((snap, i) => {
    const prev = all[i + 1];
    let dHtml = '';
    if (prev && prev.total > 0) {
      const d = ((snap.total - prev.total) / prev.total) * 100;
      const c = d >= 0 ? 'var(--green)' : 'var(--red)';
      dHtml = `<div class="hcard-delta" style="color:${c}">${d >= 0 ? '+' : ''}${d.toFixed(2)}% vs ant.</div>`;
    }

    // Compatibilidad: analysis puede ser string (v1) u objeto (v2)
    const hasAnalysis = snap.analysis && (typeof snap.analysis === 'string'
      ? snap.analysis.length > 0
      : (snap.analysis.anthropic || snap.analysis.openai));

    const card = document.createElement('div');
    card.className = 'hcard' + (i === 0 ? ' active' : '');
    card.innerHTML = `
      <div class="hcard-date">${snap.dateKey}</div>
      <div class="hcard-total">${fmt(snap.total)}</div>
      ${dHtml}
      ${hasAnalysis ? '<div class="hcard-tag">✦ con análisis</div>' : ''}
    `;
    card.onclick = () => loadHistSnap(snap);
    grid.appendChild(card);
  });
}

export function loadHistSnap(snap) {
  state.portfolio.length = 0;
  state.portfolio.push(...snap.portfolio.map(r => ({ ...r })));
  if (snap.targets) {
    state.targets.length = 0;
    state.targets.push(...snap.targets.map(t => ({ ...t })));
  }
  document.getElementById('notes').value = snap.notes || '';

  if (snap.analysis) {
    if (typeof snap.analysis === 'string') {
      state.lastAnalysis = { anthropic: snap.analysis, openai: '', consensus: '' };
      showAnalysis('anthropic', snap.analysis, 'Claude Opus', snap.dateKey);
    } else {
      state.lastAnalysis = { ...snap.analysis };
      if (snap.analysis.anthropic) showAnalysis('anthropic', snap.analysis.anthropic, 'Claude Opus', snap.dateKey);
      if (snap.analysis.openai)    showAnalysis('openai',    snap.analysis.openai,    'GPT-4o',       snap.dateKey);
      if (snap.analysis.consensus) showAnalysis('consenso',  snap.analysis.consensus, 'Consenso',     snap.dateKey);
    }
  }

  import('./table.js').then(({ renderTable }) => renderTable());
  updateWeekBadge(snap.dateKey);
}

export async function clearHistory() {
  if (!confirm('¿Borrar todo el historial guardado? Esta acción no se puede deshacer.')) return;
  await dbClearStore(STORE);
  state.prevSnap = null;
  await renderHistory();
}
