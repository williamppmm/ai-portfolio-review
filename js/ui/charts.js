import { state }          from '../state.js';
import { groupPortfolio }  from '../portfolio/calculations.js';
import { GROUP_COLORS }    from '../portfolio/classify.js';

export function renderCharts(comp) {
  const g     = groupPortfolio(comp);
  const gkeys = Object.keys(g).filter(k => g[k] > 0);
  const colors = gkeys.map(k => GROUP_COLORS[k] || '#888');

  if (state.donutCh) state.donutCh.destroy();
  state.donutCh = new Chart(document.getElementById('c-donut').getContext('2d'), {
    type: 'doughnut',
    data: {
      labels:   gkeys,
      datasets: [{ data: gkeys.map(k => parseFloat(g[k].toFixed(1))), backgroundColor: colors, borderWidth: 1, borderColor: '#0d1018', hoverOffset: 4 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '62%',
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.label}: ${c.parsed.toFixed(1)}%` } } },
    },
  });

  const bkeys      = state.targets.map(t => t.grupo);
  const shortLabels = { 'EE.UU. Core': 'US', 'Internacional': 'Intl', 'Small Cap': 'SC', 'Bonos': 'Bond', 'Oro': 'Gold', 'Acciones ind.': 'Acc', 'Cripto': 'Cryp', 'Liquidez': 'Cash' };
  const act = bkeys.map(k => parseFloat((g[k] || 0).toFixed(1)));
  const tgt = state.targets.map(t => t.pct);

  if (state.barCh) state.barCh.destroy();
  state.barCh = new Chart(document.getElementById('c-bar').getContext('2d'), {
    type: 'bar',
    data: {
      labels:   bkeys.map(k => shortLabels[k] || k),
      datasets: [
        { label: 'Actual', data: act, backgroundColor: '#378ADD', borderRadius: 3, barPercentage: .42 },
        { label: 'Target', data: tgt, backgroundColor: 'rgba(232,160,32,.6)', borderRadius: 3, barPercentage: .42 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${c.parsed.y.toFixed(1)}%` } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#3e4253', font: { size: 9, family: 'DM Mono' } } },
        y: { min: 0, max: 42, grid: { color: 'rgba(26,31,46,.9)' }, ticks: { color: '#3e4253', font: { size: 9, family: 'DM Mono' }, callback: v => v + '%' } },
      },
    },
  });
}
