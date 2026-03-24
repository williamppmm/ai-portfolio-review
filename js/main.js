// ── Orquestador principal ───────────────────────────────────────────────────
import { state }                      from './state.js';
import { initDB, getApiKey, setApiKey, STORE } from './storage/db.js';
import { dbGetAll }                    from './storage/db.js';
import { updateWeekBadge }             from './utils/dates.js';
import { setStatus, setPriceTimestamp } from './utils/status.js';
import { fetchPrices }                 from './services/prices.js';
import { generateDualAnalysis, generateSingleAnalysis } from './services/analysis.js';
import { renderTable, addRow as _addRow, removeRow as _removeRow, upRow as _upRow } from './ui/table.js';
import { renderTargets, upTarget as _upTarget } from './ui/targets.js';
import { saveSnapshot, renderHistory, loadHistSnap as _loadHistSnap, clearHistory as _clearHistory } from './ui/history.js';
import { switchTab, setTabLoading, setTabError, showAnalysis, resetAnalysisBoxes } from './ui/analysisBox.js';
import { renderRebalancer }            from './ui/rebalancer.js';

// ── Exponer funciones al scope global (usadas por onclick en el HTML) ────────
window.addRow        = () => { _addRow(); };
window.removeRow     = idx => { _removeRow(idx); };
window.upRow         = (idx, f, v) => { _upRow(idx, f, v); };
window.upTarget      = (idx, v) => { _upTarget(idx, v); };
window.openApiModal  = openApiModal;
window.closeApiModal = closeApiModal;
window.saveApiKeys   = saveApiKeys;
window.fetchPrices   = doFetchPrices;
window.saveSnapshot  = doSaveSnapshot;
window.generateDualAnalysis = doDualAnalysis;
window.generateSingleAnalysis = doSingleAnalysis;
window.loadHistSnap  = _loadHistSnap;
window.clearHistory  = async () => { await _clearHistory(); };
window.switchTab     = switchTab;
window.calcRebalance = doCalcRebalance;

// ── API Key modal ────────────────────────────────────────────────────────────
async function openApiModal() {
  const [ak, ok] = await Promise.all([getApiKey('anthropic'), getApiKey('openai')]);
  document.getElementById('inp-anthropic-key').value = ak;
  document.getElementById('inp-openai-key').value    = ok;
  document.getElementById('modal-apikeys').classList.remove('hidden');
}

function closeApiModal() {
  document.getElementById('modal-apikeys').classList.add('hidden');
}

async function saveApiKeys() {
  const ak = document.getElementById('inp-anthropic-key').value.trim();
  const ok = document.getElementById('inp-openai-key').value.trim();
  if (ak) await setApiKey('anthropic', ak);
  if (ok) await setApiKey('openai',    ok);
  closeApiModal();
  setStatus('Keys guardadas ✓', 'var(--green)');
  checkApiKeys();
}

async function checkApiKeys() {
  const [ak, ok] = await Promise.all([getApiKey('anthropic'), getApiKey('openai')]);
  const bar = document.getElementById('alert-apikey');

  if (ak && ok) {
    bar.classList.add('hidden');
  } else {
    const missing = [!ak && 'Anthropic', !ok && 'OpenAI'].filter(Boolean).join(' y ');
    bar.querySelector('span').textContent = `⚠ Sin API key de ${missing} — `;
    bar.classList.remove('hidden');
  }
}

// ── Fetch precios ────────────────────────────────────────────────────────────
async function doFetchPrices() {
  const btn = document.getElementById('btn-prices');
  btn.innerHTML = '<span class="dots"><span></span><span></span><span></span></span> Buscando';
  btn.disabled  = true;

  renderTable(); // muestra estado "loading"

  try {
    const { updated, failed } = await fetchPrices();
    const timeStr = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
    setPriceTimestamp(
      `Precios: ${timeStr} · ${updated} ok${failed ? ` · ${failed} sin datos` : ''}`,
      failed > 0 ? 'var(--gold)' : 'var(--green)',
    );
    renderTable();
    setStatus(`↻ ${updated} precios actualizados`, 'var(--green)');
  } catch (err) {
    state.portfolio.forEach(r => { state.priceStatus[r.ticker.toUpperCase()] = 'error'; });
    renderTable();
    setStatus('Error al obtener precios: ' + err.message, 'var(--red)');
  }

  btn.innerHTML = '↻ Actualizar precios';
  btn.disabled  = false;
}

// ── Guardar snapshot ─────────────────────────────────────────────────────────
async function doSaveSnapshot() {
  await saveSnapshot();
  setStatus('✓ Guardado', 'var(--green)');
}

// ── Doble análisis (Anthropic + OpenAI + Consenso) ───────────────────────────
async function doDualAnalysis() {
  const btn = document.getElementById('btn-analyze');
  btn.innerHTML = '<span class="dots"><span></span><span></span><span></span></span> Analizando';
  btn.disabled  = true;

  // Mostrar loading en los 3 tabs y activar tab Anthropic
  ['anthropic', 'openai', 'consenso'].forEach(setTabLoading);
  switchTab('anthropic');

  try {
    const data   = await generateDualAnalysis();
    const dateKey = new Date().toISOString().split('T')[0];

    if (data.anthropic?.analysis) showAnalysis('anthropic', data.anthropic.analysis, 'Claude Opus', dateKey);
    else if (data.anthropic?.error) setTabError('anthropic', data.anthropic.error);

    if (data.openai?.analysis) showAnalysis('openai', data.openai.analysis, 'GPT-4o', dateKey);
    else if (data.openai?.error) setTabError('openai', data.openai.error);

    if (data.consensus?.analysis) showAnalysis('consenso', data.consensus.analysis, 'Consenso', dateKey);
    else if (data.consensus?.error) setTabError('consenso', data.consensus.error);

    state.lastAnalysis = {
      anthropic: data.anthropic?.analysis || '',
      openai:    data.openai?.analysis    || '',
      consensus: data.consensus?.analysis || '',
    };

    document.getElementById('ana-meta').textContent =
      `${data.anthropic?.model || ''} · ${data.openai?.model || ''} · ${dateKey}`;

    await saveSnapshot();
    setStatus('✓ Análisis guardado', 'var(--green)');
  } catch (err) {
    ['anthropic', 'openai', 'consenso'].forEach(t => setTabError(t, err.message));
    setStatus('Error: ' + err.message, 'var(--red)');
  }

  btn.innerHTML = '⟳ Doble análisis';
  btn.disabled  = false;
}

// ── Análisis individual (un solo modelo) ─────────────────────────────────────
async function doSingleAnalysis(provider) {
  if (!provider) return;
  const tab = provider === 'anthropic' ? 'anthropic' : 'openai';
  const btn = document.getElementById(`btn-single-${provider}`);
  if (btn) { btn.innerHTML = '<span class="dots"><span></span><span></span><span></span></span>'; btn.disabled = true; }

  setTabLoading(tab);
  switchTab(tab);

  try {
    const data    = await generateSingleAnalysis(provider);
    const dateKey  = new Date().toISOString().split('T')[0];
    const label    = provider === 'anthropic' ? 'Claude Opus' : 'GPT-4o';

    showAnalysis(tab, data.analysis, label, dateKey);
    state.lastAnalysis[provider] = data.analysis;
    await saveSnapshot();
    setStatus(`✓ Análisis ${label}`, 'var(--green)');
  } catch (err) {
    setTabError(tab, err.message);
    setStatus('Error: ' + err.message, 'var(--red)');
  }

  if (btn) { btn.innerHTML = provider === 'anthropic' ? '✦ Anthropic' : '✦ OpenAI'; btn.disabled = false; }
}

// ── Recomendador de rebalanceo ────────────────────────────────────────────────
function doCalcRebalance() {
  const amount = parseFloat(document.getElementById('inp-contrib').value);
  renderRebalancer(amount);
}

// ── Init ──────────────────────────────────────────────────────────────────────
async function init() {
  await initDB();
  await checkApiKeys();

  const all = await dbGetAll(STORE);
  all.sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  if (all.length > 0) {
    const latest = all[0];
    state.prevSnap = latest;
    state.portfolio.length = 0;
    state.portfolio.push(...latest.portfolio.map(r => ({ ...r })));
    if (latest.targets) {
      state.targets.length = 0;
      state.targets.push(...latest.targets.map(t => ({ ...t })));
    }
    document.getElementById('notes').value = '';
  }

  updateWeekBadge();
  resetAnalysisBoxes();
  renderTable();
  await renderHistory();
}

init();
