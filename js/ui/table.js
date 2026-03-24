import { state }               from '../state.js';
import { calc }                from '../portfolio/calculations.js';
import { fmt }                 from '../utils/format.js';
import { updateStats }         from './stats.js';
import { renderCharts }        from './charts.js';
import { renderTargets }       from './targets.js';

export function renderTable() {
  const comp  = calc(state.portfolio);
  const tot   = comp.reduce((s, r) => s + r.value, 0);
  const tbody = document.getElementById('ptbody');
  tbody.innerHTML = '';

  comp.forEach((row, idx) => {
    // Delta semana
    let deltaHtml = '';
    if (state.prevSnap) {
      const pr = state.prevSnap.portfolio.find(p => p.ticker === row.ticker);
      if (pr) {
        const pv = (+pr.units || 0) * (+pr.price || 0);
        if (pv > 0) {
          const d   = ((row.value - pv) / pv) * 100;
          const cls = d > 0 ? 'dpos' : d < 0 ? 'dneg' : 'dneu';
          deltaHtml = `<span class="delta ${cls}">${d > 0 ? '+' : ''}${d.toFixed(1)}%</span>`;
        }
      }
    }

    const ps    = state.priceStatus[row.ticker.toUpperCase()] || 'stale';
    let prIco   = '';
    if (ps === 'loading') prIco = '<span class="pr-loading" style="font-size:9px;margin-left:3px">…</span>';
    else if (ps === 'ok') prIco = '<span class="pr-ok"  style="font-size:9px;margin-left:3px">✓</span>';
    else if (ps === 'error') prIco = '<span class="pr-err" style="font-size:9px;margin-left:3px">!</span>';

    const priceDisplay = (+row.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const tr = document.createElement('tr');
    tr.className = 'data-row';
    tr.innerHTML = `
      <td><input class="cin tk" value="${row.ticker}" onchange="upRow(${idx},'ticker',this.value)"></td>
      <td><input class="cin cl" value="${row.clase}"  onchange="upRow(${idx},'clase',this.value)"></td>
      <td><input class="cin nu" type="number" step="any" value="${row.units}" onchange="upRow(${idx},'units',this.value)"></td>
      <td class="pr-cell pr-${ps}" id="prcell-${row.ticker}">
        ${priceDisplay}${prIco}
      </td>
      <td class="cv">${fmt(row.value)}</td>
      <td class="cp">${row.pct.toFixed(2)}%</td>
      <td style="padding:2px 6px">${deltaHtml}</td>
      <td style="padding:2px 4px"><button class="btn btn-danger" onclick="removeRow(${idx})">✕</button></td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById('tot-val').textContent = fmt(tot);
  updateStats(comp, tot);
  renderCharts(comp);
  renderTargets(comp);
}

export function upRow(idx, field, val) {
  state.portfolio[idx][field] = field === 'ticker' ? val.toUpperCase() : val;
  renderTable();
}

export function removeRow(idx) {
  state.portfolio.splice(idx, 1);
  renderTable();
}

export function addRow() {
  state.portfolio.push({ ticker: '', clase: '', units: 0, price: 0 });
  renderTable();
  const ins = document.querySelectorAll('.cin.tk');
  ins[ins.length - 1].focus();
}
