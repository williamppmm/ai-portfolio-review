import { calcRebalance } from '../portfolio/rebalance.js';
import { fmt }           from '../utils/format.js';
import { GROUP_COLORS }  from '../portfolio/classify.js';

export function renderRebalancer(newCash) {
  const out = document.getElementById('rebalancer-out');
  if (!newCash || newCash <= 0) {
    out.innerHTML = '';
    return;
  }

  const { proposals, simulation, totalCash, message } = calcRebalance(newCash);

  if (message && proposals.length === 0) {
    out.innerHTML = `<div style="color:var(--gold);font-family:'DM Mono',monospace;font-size:12px;padding:10px 0">${message}</div>`;
    return;
  }
  if (proposals.length === 0) {
    out.innerHTML = `<div style="color:var(--text3);font-family:'DM Mono',monospace;font-size:12px;padding:10px 0">Sin propuestas disponibles.</div>`;
    return;
  }

  // ── Tabla de propuestas ─────────────────────────────────────────────────────
  let tableRows = proposals.map(p => {
    const dot   = `<span style="width:8px;height:8px;border-radius:50%;background:${GROUP_COLORS[p.grupo] || '#888'};display:inline-block;margin-right:5px;flex-shrink:0"></span>`;
    const unStr = p.units ? `<span style="color:var(--text3);font-size:10px">× ${(+p.units).toFixed(4)} u</span>` : '';
    const pctArr = `${p.currentWeight}%→<strong style="color:var(--green)">${(+p.newWeight).toFixed(1)}%</strong>`;
    const tgtMr  = `<span style="color:var(--text3);font-size:10px">(tgt ${p.targetWeight}%)</span>`;
    return `
      <tr>
        <td style="padding:5px 8px;border-bottom:1px solid var(--border)">
          <div style="display:flex;align-items:center">${dot}<code style="color:var(--gold)">${p.ticker}</code></div>
          <div style="font-size:10px;color:var(--text3);margin-top:1px">${p.grupo}</div>
        </td>
        <td style="padding:5px 8px;border-bottom:1px solid var(--border);color:var(--red);font-size:11px">−${(+p.deficit).toFixed(1)}%</td>
        <td style="padding:5px 8px;border-bottom:1px solid var(--border);text-align:right;font-weight:600;color:var(--text)">${fmt(p.amount)}<br>${unStr}</td>
        <td style="padding:5px 8px;border-bottom:1px solid var(--border);font-size:11px;white-space:nowrap">${pctArr}<br>${tgtMr}</td>
      </tr>`;
  }).join('');

  // ── Barra de progreso del total asignado ────────────────────────────────────
  const totalAssigned   = proposals.reduce((s, p) => s + p.amount, 0);
  const assignedPct     = Math.min((totalAssigned / totalCash) * 100, 100);
  const remaining       = totalCash - totalAssigned;

  // ── Simulación post-aporte ──────────────────────────────────────────────────
  const simRows = (simulation || []).map(s => {
    const cur     = (+s.currentPct).toFixed(1);
    const nw      = (+s.newWeight).toFixed(1);
    const dev     = +s.newWeight - s.targetWeight;
    const devCls  = Math.abs(dev) > 2 ? (dev > 0 ? 'dpos' : 'dneg') : 'dneu';
    const dot     = `<span style="width:7px;height:7px;border-radius:50%;background:${GROUP_COLORS[s.grupo] || '#888'};display:inline-block;margin-right:5px"></span>`;
    return `
      <tr>
        <td style="padding:3px 7px;border-bottom:1px solid var(--border);font-size:11px">
          <div style="display:flex;align-items:center">${dot}${s.grupo}</div>
        </td>
        <td style="padding:3px 7px;border-bottom:1px solid var(--border);font-family:'DM Mono',monospace;font-size:11px;color:var(--text2)">${cur}%</td>
        <td style="padding:3px 7px;border-bottom:1px solid var(--border);font-family:'DM Mono',monospace;font-size:11px;color:var(--green)">${nw}%</td>
        <td style="padding:3px 7px;border-bottom:1px solid var(--border);font-family:'DM Mono',monospace;font-size:10px;text-align:center">${s.targetWeight}%</td>
        <td style="padding:3px 7px;border-bottom:1px solid var(--border);text-align:right">
          <span class="delta ${devCls}" style="font-size:10px">${dev >= 0 ? '+' : ''}${dev.toFixed(1)}%</span>
        </td>
      </tr>`;
  }).join('');

  out.innerHTML = `
    <!-- Propuestas de compra -->
    <div class="slabel" style="margin-bottom:6px">Propuesta de compra</div>
    <div class="tbl-wrap">
      <table style="width:100%;border-collapse:collapse;font-family:'DM Mono',monospace;font-size:12px">
        <thead>
          <tr>
            <th style="text-align:left;padding:4px 8px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);border-bottom:1px solid var(--border)">Ticker / Grupo</th>
            <th style="text-align:left;padding:4px 8px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);border-bottom:1px solid var(--border)">Déficit</th>
            <th style="text-align:right;padding:4px 8px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);border-bottom:1px solid var(--border)">Asignar</th>
            <th style="padding:4px 8px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);border-bottom:1px solid var(--border)">Peso actual → nuevo</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>

    <!-- Barra resumen -->
    <div style="margin-top:10px;padding:10px 12px;background:var(--bg3);border:1px solid var(--border);border-radius:var(--r)">
      <div style="display:flex;justify-content:space-between;font-family:'DM Mono',monospace;font-size:11px;margin-bottom:6px">
        <span style="color:var(--text2)">Total asignado</span>
        <span style="color:var(--text)">${fmt(totalAssigned)} / ${fmt(totalCash)}${remaining > 0.5 ? `<span style="color:var(--text3);margin-left:6px">(${fmt(remaining)} a Liquidez)</span>` : ''}</span>
      </div>
      <div style="height:4px;background:var(--bg2);border-radius:2px">
        <div style="height:4px;background:var(--green);border-radius:2px;width:${assignedPct.toFixed(1)}%;transition:width .4s"></div>
      </div>
    </div>

    <!-- Simulación post-aporte -->
    <details style="margin-top:10px">
      <summary style="font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--text3);cursor:pointer;outline:none;padding:4px 0">
        ▶ Portafolio simulado post-aporte
      </summary>
      <div class="tbl-wrap" style="margin-top:8px">
        <table style="width:100%;border-collapse:collapse;font-family:'DM Mono',monospace;font-size:12px">
          <thead>
            <tr>
              <th style="text-align:left;padding:3px 7px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);border-bottom:1px solid var(--border)">Grupo</th>
              <th style="padding:3px 7px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);border-bottom:1px solid var(--border)">Actual</th>
              <th style="padding:3px 7px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);border-bottom:1px solid var(--border)">Post-aporte</th>
              <th style="padding:3px 7px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);border-bottom:1px solid var(--border);text-align:center">Target</th>
              <th style="text-align:right;padding:3px 7px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);border-bottom:1px solid var(--border)">Δ vs target</th>
            </tr>
          </thead>
          <tbody>${simRows}</tbody>
        </table>
      </div>
    </details>
  `;
}
