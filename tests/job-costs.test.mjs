import assert from 'node:assert/strict';
import test from 'node:test';
import { calculate, PRESETS } from '../dist/pricing.mjs';
import { compareJob, parseActuals, recordActuals, serviceInsights } from '../dist/job-costs.mjs';

const draft = { ...PRESETS.cleaning, tax: 10, deposit: 50 };
const quote = { draft, result: calculate(draft) };
const actuals = {
  workHours: 4, travelHours: 1, rate: 25, materials: 25, travel: 10,
  other: 0, overhead: 15, approvedExtra: 0, pendingScope: true,
};

test('preserves the saved estimate and calculates actual margin before tax and deposits', () => {
  const original = structuredClone(quote);
  const comparison = compareJob(quote, actuals);
  assert.equal(comparison.planned.revenue, quote.result.price);
  assert.equal(comparison.planned.cost, quote.result.cost);
  assert.equal(comparison.planned.buffer, quote.result.buffer);
  assert.equal(comparison.actual.revenue, quote.result.price);
  assert.equal(comparison.actual.cost, 175);
  assert.equal(comparison.actual.buffer, null);
  assert.equal(comparison.actual.profit, quote.result.price - 175);
  assert.equal(comparison.belowTarget, true);
  assert.equal(comparison.pendingScope, true);
  assert.deepEqual(quote, original);
});

test('keeps unknown amounts distinct from zero, including on older saved quotes', () => {
  assert.equal(compareJob(quote).actual.margin, null);
  const partial = compareJob(quote, { ...actuals, materials: null });
  assert.equal(partial.actual.cost, null);
  assert.equal(partial.actual.profit, null);
  const noRevenueConfirmation = compareJob(quote, { ...actuals, approvedExtra: null });
  assert.equal(noRevenueConfirmation.actual.revenue, null);
  assert.equal(noRevenueConfirmation.actual.cost, 175);
  assert.equal(noRevenueConfirmation.actual.margin, null);
});

test('counts approved extra revenue and flags jobs below cost', () => {
  const approved = compareJob(quote, { ...actuals, approvedExtra: 50 });
  assert.equal(approved.actual.revenue, quote.result.price + 50);
  const loss = compareJob(quote, { ...actuals, materials: 200 });
  assert.equal(loss.belowCost, true);
});

test('leaves margin undefined for zero revenue and validates input ranges', () => {
  const result = compareJob({ ...quote, result: { ...quote.result, price: 0 } }, actuals);
  assert.equal(result.planned.margin, null);
  assert.equal(result.actual.margin, null);
  assert.equal(result.actual.profit, -175);
  const data = new FormData();
  data.set('materials', '0');
  assert.equal(parseActuals(data).materials, 0);
  assert.equal(parseActuals(data).other, null);
  data.set('materials', '-1');
  assert.throws(() => parseActuals(data), /Materials/);
});

test('uses final invoice revenue including discounts without altering approved extras or the quote', () => {
  const result = compareJob(quote, { ...actuals, approvedExtra: 50, finalRevenue: 150 });
  assert.equal(result.revenueConfirmed, true);
  assert.equal(result.actual.revenue, 150);
  assert.equal(result.actual.profit, -25);
  assert.equal(result.belowCost, true);
  assert.equal(compareJob(quote, { ...actuals, finalRevenue: 0 }).actual.margin, null);
});

test('records scope changes once and keeps the original quote', () => {
  const initial = recordActuals(quote, { ...actuals, scopeNote: 'Extra room' }, '2026-12-21T00:00:00Z');
  assert.equal(initial.scopeHistory.length, 1);
  const same = recordActuals(initial, { ...actuals, scopeNote: 'Extra room' }, '2026-12-21T01:00:00Z');
  assert.equal(same.scopeHistory.length, 1);
  const approved = recordActuals(same, { ...actuals, pendingScope: false, approvedExtra: 25, scopeNote: 'Approved' }, '2026-12-21T02:00:00Z');
  assert.equal(approved.scopeHistory.length, 2);
  assert.equal(approved.scopeHistory[0].pending, true);
  assert.equal(approved.scopeHistory[1].approvedExtra, 25);
  assert.deepEqual(approved.result, quote.result);
});

test('service profitability uses complete final invoices and isolates currencies', () => {
  const sample = { ...quote, currency: 'USD' };
  const entries = [
    { ...sample, actuals: { ...actuals, finalRevenue: 150 } },
    { ...sample, actuals: { ...actuals, finalRevenue: 250 } },
    { ...sample, actuals },
    { ...sample, actuals: { ...actuals, finalRevenue: 250, materials: null } },
    { ...sample, status: 'Declined', actuals: { ...actuals, finalRevenue: 250 } },
    { ...sample, currency: 'CAD', actuals: { ...actuals, finalRevenue: 250 } },
  ];
  const groups = serviceInsights(entries);
  assert.equal(groups.length, 2);
  const usd = groups.find(group => group.currency === 'USD');
  assert.equal(usd.count, 2);
  assert.equal(usd.revenue, 400);
  assert.equal(usd.profit, 50);
  assert.equal(usd.margin, 12.5);
  assert.equal(usd.lossJobs, 1);
  assert.equal(usd.avgActualCost, 175);
  assert.equal(usd.referencePrice, 250);
});
