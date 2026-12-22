export const actualFields = [
  ['workHours', 'Work person-hours', 50000],
  ['travelHours', 'Travel & admin person-hours', 5000],
  ['rate', 'Actual labor cost per person-hour', 10000],
  ['materials', 'Materials & supplies', 1000000],
  ['travel', 'Travel expenses', 1000000],
  ['other', 'Other direct costs', 1000000],
  ['overhead', 'Allocated overhead for the job', 55000000000],
  ['approvedExtra', 'Approved extra revenue before tax', 1000000],
  ['finalRevenue', 'Final invoiced amount before tax (optional)', 1000000000],
];

export function parseActuals(data) {
  const actuals = {};
  for (const [key, label, max] of actualFields) {
    const raw = data.get(key);
    const value = raw === null || raw === '' ? null : Number(raw);
    if (value !== null && (!Number.isFinite(value) || value < 0 || value > max)) {
      throw new Error(`${label} must be between 0 and ${max}.`);
    }
    actuals[key] = value;
  }
  actuals.pendingScope = data.get('pendingScope') === 'on';
  actuals.scopeNote = String(data.get('scopeNote') ?? '').trim().slice(0, 500);
  return actuals;
}

const rounded = value => Math.round(value * 100) / 100;
const margin = (revenue, profit) => revenue === 0 ? null : profit / revenue * 100;

export function compareJob(quote, actuals = {}) {
  const { result, draft } = quote;
  const planned = {
    revenue: result.price,
    labor: result.labor,
    materials: Number(draft.materials),
    travel: Number(draft.travel),
    other: Number(draft.other),
    overhead: result.overhead,
    buffer: result.buffer,
    cost: result.cost,
    profit: result.profit,
    margin: margin(result.price, result.profit),
  };

  const { workHours, travelHours, rate, approvedExtra, finalRevenue } = actuals;
  const actual = {
    revenue: Number.isFinite(finalRevenue) ? rounded(finalRevenue)
      : Number.isFinite(approvedExtra) ? rounded(planned.revenue + approvedExtra) : null,
    labor: [workHours, travelHours, rate].every(Number.isFinite)
      ? rounded((workHours + travelHours) * rate) : null,
    materials: actuals.materials ?? null,
    travel: actuals.travel ?? null,
    other: actuals.other ?? null,
    overhead: actuals.overhead ?? null,
    buffer: null,
    cost: null,
    profit: null,
    margin: null,
  };
  const costs = [actual.labor, actual.materials, actual.travel, actual.other, actual.overhead];
  if (costs.every(Number.isFinite)) actual.cost = rounded(costs.reduce((sum, cost) => sum + cost, 0));
  if (actual.cost !== null && actual.revenue !== null) {
    actual.profit = rounded(actual.revenue - actual.cost);
    actual.margin = margin(actual.revenue, actual.profit);
  }
  return {
    planned,
    actual,
    costVariance: actual.cost === null ? null : rounded(actual.cost - planned.cost),
    marginVariance: actual.margin === null || planned.margin === null
      ? null : actual.margin - planned.margin,
    belowCost: actual.profit !== null && actual.profit < 0,
    belowTarget: actual.margin !== null && actual.margin + 0.001 < Number(draft.margin),
    pendingScope: actuals.pendingScope === true,
    revenueConfirmed: Number.isFinite(finalRevenue),
  };
}

export function recordActuals(quote, actuals, timestamp) {
  const previous = quote.actuals ?? {};
  const history = [...(quote.scopeHistory ?? [])];
  const relevant = actuals.pendingScope === true || actuals.scopeNote || actuals.approvedExtra > 0
    || previous.pendingScope === true || previous.scopeNote || previous.approvedExtra > 0;
  const changed = ['pendingScope', 'scopeNote', 'approvedExtra'].some(key =>
    (previous[key] ?? null) !== (actuals[key] ?? null));
  if (relevant && changed) {
    history.push({
      timestamp,
      pending: actuals.pendingScope,
      approvedExtra: actuals.approvedExtra,
      note: actuals.scopeNote,
    });
  }
  return { ...quote, actuals: { ...actuals, updatedAt: timestamp }, scopeHistory: history };
}

// Only complete jobs with explicitly entered invoice revenue inform future pricing.
export function serviceInsights(quotes) {
  const groups = new Map();
  for (const quote of quotes) {
    if (!quote.actuals || quote.status === 'Declined') continue;
    const comparison = compareJob(quote, quote.actuals);
    if (!comparison.revenueConfirmed || comparison.actual.cost === null) continue;
    const name = String(quote.draft.job).trim();
    const key = JSON.stringify([quote.currency, name.toLowerCase()]);
    const group = groups.get(key) ?? {
      name, currency: quote.currency, count: 0, revenue: 0, cost: 0, plannedCost: 0,
      profit: 0, belowTarget: 0, lossJobs: 0, targetMargin: Number(quote.draft.margin),
    };
    group.count++;
    group.revenue += comparison.actual.revenue;
    group.cost += comparison.actual.cost;
    group.plannedCost += comparison.planned.cost;
    group.profit += comparison.actual.profit;
    group.belowTarget += Number(comparison.belowTarget);
    group.lossJobs += Number(comparison.belowCost);
    group.targetMargin = Math.max(group.targetMargin, Number(quote.draft.margin));
    groups.set(key, group);
  }
  return [...groups.values()].map(group => ({
    ...group,
    avgActualCost: rounded(group.cost / group.count),
    avgCostVariance: rounded((group.cost - group.plannedCost) / group.count),
    margin: margin(group.revenue, group.profit),
    referencePrice: Math.ceil((group.cost / group.count) * 10000 / (100 - group.targetMargin) - 1e-8) / 100,
  }));
}
