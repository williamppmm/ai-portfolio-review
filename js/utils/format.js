export function fmt(n) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtK(n) {
  return n >= 1000 ? '$' + (n / 1000).toFixed(1) + 'K' : fmt(n);
}
