export const actualFields = [
  ['workHours', 'Work person-hours', 50000],
  ['travelHours', 'Travel & admin person-hours', 5000],
  ['rate', 'Actual labor cost per person-hour', 10000],
  ['materials', 'Materials & supplies', 1000000],
  ['travel', 'Travel expenses', 1000000],
  ['other', 'Other direct costs', 1000000],
  ['overhead', 'Allocated overhead for the job', 55000000000],
  ['approvedExtra', 'Approved extra revenue before tax', 1000000],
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

  const { workHours, travelHours, rate, approvedExtra } = actuals;
  const actual = {
    revenue: Number.isFinite(approvedExtra) ? rounded(planned.revenue + approvedExtra) : null,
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
  };
}
