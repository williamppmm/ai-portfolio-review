export const GROUP_COLORS = {
  'EE.UU. Core':   '#378ADD',
  'Internacional': '#1D9E75',
  'Small Cap':     '#97C459',
  'Bonos':         '#5DCAA5',
  'Oro':           '#E8A020',
  'Acciones ind.': '#AFA9EC',
  'Cripto':        '#F04545',
  'Liquidez':      '#888780',
};

// Ticker representativo por grupo para el recomendador de rebalanceo
export const GROUP_REPRESENTATIVE = {
  'EE.UU. Core':   'VOO',
  'Internacional': 'VXUS',
  'Bonos':         'BND',
  'Oro':           'IAU',
  'Small Cap':     'IJS',
  'Acciones ind.': null, // distribuir entre los existentes
  'Cripto':        'BTCUSD',
  'Liquidez':      null,
};

export function classify(ticker) {
  const raw = ticker.toUpperCase();
  if (raw === 'VOO')  return 'EE.UU. Core';
  if (raw === 'VXUS') return 'Internacional';
  if (raw === 'IJS')  return 'Small Cap';
  if (raw === 'BND' || raw === 'IEI') return 'Bonos';
  if (raw === 'IAU')  return 'Oro';
  if (['BTCUSD', 'ETHUSD', 'XRPUSD'].includes(raw)) return 'Cripto';
  return 'Acciones ind.';
}
