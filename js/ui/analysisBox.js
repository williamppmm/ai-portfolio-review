import { state }  from '../state.js';
import { md2html } from '../utils/markdown.js';

const TABS     = ['anthropic', 'openai', 'consenso'];
const TAB_LABS = { anthropic: 'Claude Opus', openai: 'GPT-4o', consenso: 'Consenso' };

/** Muestra loading en el tab indicado. */
export function setTabLoading(tab) {
  const box = document.getElementById(`analysis-box-${tab}`);
  if (!box) return;
  box.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:200px;gap:12px">
      <div class="dots"><span></span><span></span><span></span></div>
      <div style="font-family:'DM Mono',monospace;font-size:12px;color:var(--text3)">
        Generando análisis con ${TAB_LABS[tab]}…
      </div>
    </div>`;
}

/** Muestra error en el tab indicado. */
export function setTabError(tab, msg) {
  const box = document.getElementById(`analysis-box-${tab}`);
  if (!box) return;
  box.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:200px;gap:8px">
      <div style="color:var(--red);font-size:13px">Error — ${TAB_LABS[tab]}</div>
      <div style="color:var(--text3);font-family:'DM Mono',monospace;font-size:11px;max-width:340px;text-align:center">${msg}</div>
    </div>`;
}

/** Muestra el contenido de análisis en el tab indicado. */
export function showAnalysis(tab, text, modelLabel, dateKey) {
  const box = document.getElementById(`analysis-box-${tab}`);
  if (!box) return;
  box.innerHTML = '';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--border)';
  hdr.innerHTML = `
    <span style="font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold)">
      ✦ ${modelLabel || TAB_LABS[tab]}
    </span>
    <span style="font-family:'DM Mono',monospace;font-size:10px;color:var(--text3)">${dateKey || ''}</span>
  `;
  box.appendChild(hdr);

  const content = document.createElement('div');
  content.className = 'ana-content';
  content.innerHTML = md2html(text);
  box.appendChild(content);
}

/** Cambia el tab activo en la UI. */
export function switchTab(tab) {
  state.currentTab = tab;

  TABS.forEach(t => {
    const btn = document.getElementById(`tab-${t}`);
    const box = document.getElementById(`analysis-box-${t}`);
    if (btn) btn.classList.toggle('active', t === tab);
    if (box) box.style.display = t === tab ? '' : 'none';
  });
}

/** Estado inicial de los tres boxes (placeholder vacío). */
export function resetAnalysisBoxes() {
  TABS.forEach(tab => {
    const box = document.getElementById(`analysis-box-${tab}`);
    if (!box) return;
    const verb = { anthropic: 'Anthropic', openai: 'OpenAI', consenso: 'Consenso' }[tab];
    box.innerHTML = `
      <div class="ana-empty">
        <div style="font-size:28px;opacity:.12">✦</div>
        <div>Presiona <strong style="color:var(--text2)">Doble análisis</strong> para ver el análisis de ${verb}</div>
      </div>`;
  });
}
