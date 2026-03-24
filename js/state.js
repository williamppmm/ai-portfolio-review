// ── Estado global mutable compartido por todos los módulos ──────────────────

export const DEFAULT_PORTFOLIO = [
  { ticker: 'VOO',    clase: 'Large-Cap Blend (core)',    units: 13.8757,   price: 604.61  },
  { ticker: 'VXUS',   clase: 'Diversificado ex-USA',      units: 66.0045,   price: 76.44   },
  { ticker: 'BND',    clase: 'Bonos agregados',            units: 21.3216,   price: 73.65   },
  { ticker: 'IEI',    clase: 'Bonos Tesoro intermedios',   units: 5.6725,    price: 118.57  },
  { ticker: 'IAU',    clase: 'Oro físico (cobertura)',     units: 12.6061,   price: 86.85   },
  { ticker: 'IJS',    clase: 'Small-Cap Value',            units: 10.392,    price: 115.27  },
  { ticker: 'BRK.B',  clase: 'Holding diversificado',     units: 1.0648,    price: 480.29  },
  { ticker: 'NVDA',   clase: 'Semiconductores / IA',      units: 2.7399,    price: 177.98  },
  { ticker: 'KHC',    clase: 'Consumo defensivo',          units: 15,        price: 21.89   },
  { ticker: 'FISV',   clase: 'Fintech / Pagos digitales', units: 7,         price: 56.89   },
  { ticker: 'NVO',    clase: 'Farmacéutica GLP-1',         units: 15,        price: 36.58   },
  { ticker: 'BTCUSD', clase: 'Bitcoin',                   units: 0.0378,    price: 69509.80 },
  { ticker: 'ETHUSD', clase: 'Ethereum',                  units: 0.05131,   price: 2117.75 },
  { ticker: 'XRPUSD', clase: 'XRP pagos cross-border',    units: 150.24063, price: 1.44    },
];

export const DEFAULT_TARGETS = [
  { grupo: 'EE.UU. Core',   pct: 33 },
  { grupo: 'Internacional', pct: 23 },
  { grupo: 'Bonos',         pct: 13 },
  { grupo: 'Oro',           pct: 6  },
  { grupo: 'Small Cap',     pct: 5  },
  { grupo: 'Acciones ind.', pct: 8  },
  { grupo: 'Cripto',        pct: 8  },
  { grupo: 'Liquidez',      pct: 2  },
];

export const state = {
  portfolio:    DEFAULT_PORTFOLIO.map(r => ({ ...r })),
  targets:      DEFAULT_TARGETS.map(t => ({ ...t })),
  prevSnap:     null,
  lastAnalysis: { anthropic: '', openai: '', consensus: '' },
  donutCh:      null,
  barCh:        null,
  priceStatus:  {},
  currentTab:   'anthropic',
};
