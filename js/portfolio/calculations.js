import { state } from '../state.js';
import { classify } from './classify.js';

export function calc(rows) {
  const w = rows.map(r => ({ ...r, value: (+r.units || 0) * (+r.price || 0) }));
  const tot = w.reduce((s, r) => s + r.value, 0);
  return w.map(r => ({ ...r, pct: tot > 0 ? (r.value / tot) * 100 : 0 }));
}

export function total(rows) {
  return rows.reduce((s, r) => s + (+r.units || 0) * (+r.price || 0), 0);
}

export function groupPortfolio(computed) {
  const g = {};
  state.targets.forEach(t => { g[t.grupo] = 0; });
  computed.forEach(r => {
    const k = classify(r.ticker);
    if (g[k] != null) g[k] += r.pct;
    else g[k] = r.pct;
  });
  return g;
}

export function computeTargetDeviation() {
  const comp = calc(state.portfolio);
  const g = groupPortfolio(comp);
  return state.targets.map(t => ({
    grupo:     t.grupo,
    actual:    g[t.grupo] || 0,
    target:    t.pct,
    deviation: (g[t.grupo] || 0) - t.pct,
  }));
}
