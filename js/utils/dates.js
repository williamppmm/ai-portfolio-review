export function weekNum(d) {
  const s = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d - s) / 86400000 + s.getDay() + 1) / 7);
}

export function updateWeekBadge(dateKey) {
  const d = dateKey ? new Date(dateKey + 'T12:00:00') : new Date();
  const w = weekNum(d);
  document.getElementById('week-badge').textContent =
    `Sem ${w} · ${d.toLocaleDateString('es-CO', { month: 'short', day: 'numeric', year: 'numeric' })}`;
}
