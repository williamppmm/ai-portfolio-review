import { state }    from '../state.js';
import { calc }     from '../portfolio/calculations.js';
import { fmt, fmtK } from '../utils/format.js';

export function updateStats(comp, tot) {
  document.getElementById('s-total').textContent = fmtK(tot);

  const eqTickers = ['VOO', 'VXUS', 'IJS', 'BRK.B', 'NVDA', 'KHC', 'FISV', 'NVO'];
  const eq = comp.filter(r => eqTickers.includes(r.ticker.toUpperCase())).reduce((s, r) => s + r.value, 0);
  document.getElementById('s-equity').textContent  = fmtK(eq);
  document.getElementById('s-equity-p').textContent = tot > 0 ? (eq / tot * 100).toFixed(1) + '% del portafolio' : '—';

  const cvTickers = ['BND', 'IEI', 'IAU', 'BTCUSD', 'ETHUSD', 'XRPUSD'];
  const cv = comp.filter(r => cvTickers.includes(r.ticker.toUpperCase())).reduce((s, r) => s + r.value, 0);
  document.getElementById('s-cover').textContent = fmtK(cv);

  if (state.prevSnap && state.prevSnap.total > 0) {
    const d   = ((tot - state.prevSnap.total) / state.prevSnap.total) * 100;
    const clr = d >= 0 ? 'var(--green)' : 'var(--red)';
    document.getElementById('s-delta').innerHTML =
      `<span style="color:${clr}">${d >= 0 ? '+' : ''}${d.toFixed(2)}%</span> vs semana anterior`;
  }
}
