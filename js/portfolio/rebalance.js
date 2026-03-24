import { state } from '../state.js';
import { calc, groupPortfolio } from './calculations.js';
import { classify, GROUP_REPRESENTATIVE } from './classify.js';
import { fmt } from '../utils/format.js';

/**
 * Calcula la propuesta de compra para acercar el portafolio a los targets
 * sin vender ninguna posición.
 *
 * @param {number} newCash  - Capital nuevo a invertir (USD)
 * @returns {{ proposals, simulation, totalCash, message }}
 */
export function calcRebalance(newCash) {
  if (!newCash || newCash <= 0) return { proposals: [], simulation: [], totalCash: 0 };

  const comp      = calc(state.portfolio);
  const totalNow  = comp.reduce((s, r) => s + r.value, 0);
  const newTotal  = totalNow + newCash;
  const groupAct  = groupPortfolio(comp);

  // Calcular déficit por grupo
  const deficits     = {};
  let   sumDeficits  = 0;
  state.targets.forEach(t => {
    const actual  = groupAct[t.grupo] || 0;
    const deficit = Math.max(t.pct - actual, 0);
    deficits[t.grupo] = deficit;
    sumDeficits += deficit;
  });

  if (sumDeficits <= 0) {
    return {
      proposals:  [],
      simulation: buildSimulation(comp, [], newTotal, groupAct),
      totalCash:  newCash,
      message:    'El portafolio ya está en o por encima de todos los targets. Considera rebalancear vendiendo lo que está sobre-ponderado.',
    };
  }

  const proposals = [];
  state.targets.forEach(t => {
    if (deficits[t.grupo] <= 0) return;

    const allocationPct = deficits[t.grupo] / sumDeficits;
    const amount        = newCash * allocationPct;

    const ticker = resolveTickerForGroup(t.grupo, comp);
    const price  = ticker
      ? (state.portfolio.find(r => r.ticker.toUpperCase() === ticker.toUpperCase())?.price || 0)
      : 0;

    const currentGroupVal = comp
      .filter(r => classify(r.ticker) === t.grupo)
      .reduce((s, r) => s + r.value, 0);

    const newGroupVal  = currentGroupVal + amount;
    const newWeight    = (newGroupVal / newTotal) * 100;

    proposals.push({
      grupo:         t.grupo,
      ticker:        ticker || '—',
      deficit:       deficits[t.grupo],
      amount,
      currentWeight: groupAct[t.grupo] || 0,
      targetWeight:  t.pct,
      newWeight,
      units:         (price > 0 && amount >= 1) ? amount / price : null,
      price,
    });
  });

  proposals.sort((a, b) => b.amount - a.amount);

  return {
    proposals,
    simulation: buildSimulation(comp, proposals, newTotal, groupAct),
    totalCash:  newCash,
  };
}

function resolveTickerForGroup(grupo, comp) {
  const rep = GROUP_REPRESENTATIVE[grupo];
  if (rep) {
    // Usar el representante si está en el portafolio; si no, buscar otro del grupo
    if (comp.find(r => r.ticker.toUpperCase() === rep.toUpperCase())) return rep;
  }
  // Sin representante fijo: el ticker del grupo con menor peso actual
  const inGroup = comp.filter(r => classify(r.ticker) === grupo);
  if (inGroup.length === 0) return null;
  return inGroup.sort((a, b) => a.pct - b.pct)[0].ticker;
}

function buildSimulation(comp, proposals, newTotal, groupAct) {
  const map = {};
  comp.forEach(r => {
    const g = classify(r.ticker);
    map[g] = (map[g] || 0) + r.value;
  });
  proposals.forEach(p => {
    map[p.grupo] = (map[p.grupo] || 0) + p.amount;
  });

  return state.targets.map(t => ({
    grupo:       t.grupo,
    newValue:    map[t.grupo] || 0,
    currentPct:  groupAct[t.grupo] || 0,
    newWeight:   ((map[t.grupo] || 0) / newTotal) * 100,
    targetWeight: t.pct,
  }));
}
