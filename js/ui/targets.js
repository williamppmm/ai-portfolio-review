import { state }          from '../state.js';
import { calc, groupPortfolio } from '../portfolio/calculations.js';

export function renderTargets(compArg) {
  const comp = compArg || calc(state.portfolio);
  const g    = groupPortfolio(comp);
  const el   = document.getElementById('targets-list');
  el.innerHTML = '';

  state.targets.forEach((t, i) => {
    const act  = g[t.grupo] || 0;
    const diff = act - t.pct;
    const dcls = diff > 2 ? 'dpos' : diff < -2 ? 'dneg' : 'dneu';
    const fillW = Math.min(act / 50 * 100, 100);
    const tgtW  = Math.min(t.pct / 50 * 100, 100);

    const row = document.createElement('div');
    row.className = 'tbar-row';
    row.innerHTML = `
      <span style="width:82px;color:var(--text2);font-size:10px;
        white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${t.grupo}">${t.grupo}</span>
      <div class="tbar-track" style="flex:1">
        <div class="tbar-fill" style="width:${fillW.toFixed(1)}%"></div>
        <div class="tbar-marker" style="left:${tgtW.toFixed(1)}%"></div>
        <div style="height:4px"></div>
      </div>
      <span style="width:32px;text-align:right;color:var(--text2)">${act.toFixed(1)}%</span>
      <input type="number" value="${t.pct}" min="0" max="100" step="1" title="Target %"
        style="width:34px;background:var(--bg3);border:1px solid var(--border);border-radius:4px;
               color:var(--text2);font-family:'DM Mono',monospace;font-size:11px;padding:2px 4px;text-align:center"
        onchange="upTarget(${i},this.value)">
      <span class="delta ${dcls}" style="width:38px;text-align:right">${diff > 0 ? '+' : ''}${diff.toFixed(1)}%</span>
    `;
    el.appendChild(row);
  });

  // Leyenda
  const leg = document.createElement('div');
  leg.style.cssText = 'display:flex;gap:14px;margin-top:5px;font-family:"DM Mono",monospace;font-size:10px;color:var(--text3)';
  leg.innerHTML = `
    <span style="display:flex;align-items:center;gap:4px">
      <span style="width:10px;height:4px;background:#378ADD;border-radius:2px;display:inline-block"></span>Actual</span>
    <span style="display:flex;align-items:center;gap:4px">
      <span style="width:2px;height:7px;background:var(--gold);opacity:.75;display:inline-block"></span>Target</span>
    <span><span class="delta dpos" style="padding:1px 4px">+</span> sobre</span>
    <span><span class="delta dneg" style="padding:1px 4px">−</span> bajo</span>
  `;
  el.appendChild(leg);
}

export function upTarget(idx, val) {
  state.targets[idx].pct = parseFloat(val) || 0;
  const comp = calc(state.portfolio);
  renderTargets(comp);
  // importar renderCharts inline para evitar circular
  import('../ui/charts.js').then(({ renderCharts }) => renderCharts(comp));
}
