import { actualFields, compareJob, serviceInsights } from './job-costs.mjs';

export function jobCostsPage(quote, { esc, heading, money, num }) {
  const recorded = quote.actuals ?? {};
  const { planned, actual, costVariance, marginVariance, belowCost, belowTarget, pendingScope, revenueConfirmed } =
    compareJob(quote, recorded);
  const format = value => value === null ? '—' : money(value, quote.currency);
  const percent = value => value === null ? '—' : `${num(value)}%`;
  const signed = (value, formatValue) => value > 0 ? '+' + formatValue(value) : formatValue(value);
  const savedAt = recorded.updatedAt ? new Date(recorded.updatedAt).toLocaleString() : '';
  const costNote = costVariance === null ? '' : `Cost variance ${signed(costVariance, format)}`;
  const marginNote = marginVariance === null ? '' :
    `Margin change ${signed(marginVariance, num)} percentage points`;
  const inputs = actualFields.map(([key, label, max]) => `
    <div class="field">
      <label for="actual-${key}">${label}</label>
      <input id="actual-${key}" name="${key}" type="number" inputmode="decimal"
        min="0" max="${max}" step="0.01" value="${esc(recorded[key] ?? '')}">
    </div>`).join('');
  const rows = [
    [revenueConfirmed ? 'Final invoiced revenue' : 'Estimated pre-tax revenue', 'revenue'], ['Labor', 'labor'], ['Materials & supplies', 'materials'],
    ['Travel expenses', 'travel'], ['Other direct costs', 'other'], ['Allocated overhead', 'overhead'],
    ['Contingency reserve', 'buffer'], ['Total job cost', 'cost'], ['Profit after allocated costs', 'profit'],
  ];
  return heading('Compare quote with actuals', `${esc(quote.draft.job)} · ${esc(quote.id)} · ${esc(quote.currency)}`,
    `<a class="btn secondary" href="#view/${esc(quote.id)}">Back to saved quote</a>`) + `
    <div class="calculator-grid">
      <section class="card form-card">
        <h2>Actual job costs</h2>
        <p class="subtitle">Enter combined hours for everyone who worked on the job and their blended labor rate. Leave unknown amounts blank and enter 0 for costs you did not incur.</p>
        <form id="job-costs-form">
          <div class="fields">${inputs}</div>
          <p class="help">Enter 0 if there was no approved extra revenue. Enter the final invoiced amount when the job is finished, including approved changes and discounts. Until then revenue is an estimate based on the quote and approved extras. Tax, deposits and cash collected are excluded.</p>
          <label><input type="checkbox" name="pendingScope" ${recorded.pendingScope ? 'checked' : ''}> Scope change awaiting approval</label>
          <div class="field" style="margin-top:16px"><label for="scope-note">Scope change note (optional)</label><textarea id="scope-note" name="scopeNote" maxlength="500" rows="3" placeholder="Extra work, customer approval or price reduction">${esc(recorded.scopeNote ?? '')}</textarea></div>
          <div class="inline-actions" style="margin-top:16px">
            <button class="btn primary" type="submit">Save actuals</button>
            <span class="help" role="status">${savedAt ? `Saved ${esc(savedAt)}` : 'Saved in this browser'}</span>
          </div>
        </form>
      </section>
      <section class="card form-card table-scroll" aria-label="Margin comparison">
        <h2>Planned vs. actual</h2>
        <p class="subtitle">The planned column uses your saved quote. Both cost totals include allocated overhead. The contingency reserve appears only in the plan.</p>
        <table class="quote-table">
          <thead><tr><th scope="col">Measure</th><th scope="col">Planned</th><th scope="col">Actual</th></tr></thead>
          <tbody>
            ${rows.map(([label, key]) => `<tr><th scope="row">${label}</th><td>${format(planned[key])}</td><td>${format(actual[key])}</td></tr>`).join('')}
            <tr><th scope="row">Margin</th><td>${percent(planned.margin)}</td><td>${percent(actual.margin)}</td></tr>
          </tbody>
        </table>
        ${costNote ? `<p><strong>${costNote}</strong> · actual cost minus planned cost</p>` : ''}
        ${marginNote ? `<p><strong>${marginNote}</strong></p>` : ''}
        ${actual.cost === null || actual.revenue === null ? '<p class="notice">Complete the actual costs and enter approved extras or final invoice revenue to see profit and margin.</p>' : ''}
        ${actual.revenue === 0 ? '<p class="notice">Margin is undefined at zero revenue.</p>' : ''}
        ${belowCost ? '<p class="notice danger">Actual job costs exceed recorded pre-tax revenue.</p>' : ''}
        ${belowTarget ? `<p class="notice warning">Actual margin is below your ${num(Number(quote.draft.margin))}% target.</p>` : ''}
        ${pendingScope ? '<p class="notice warning">A scope change is awaiting approval. Include only approved extras in revenue.</p>' : ''}
      </section>
    </div>
    <section class="card form-card" style="margin-top:20px">
      <h2>Scope change history</h2>
      <p class="subtitle">Saved changes to the approval flag, note and cumulative approved extras.</p>
      ${(quote.scopeHistory ?? []).length ? `<div class="table-scroll"><table class="quote-list">
        <thead><tr><th>Date</th><th>Approval</th><th>Approved extras (total)</th><th>Note</th></tr></thead>
        <tbody>${quote.scopeHistory.map(entry => `<tr><td>${esc(new Date(entry.timestamp).toLocaleString())}</td><td>${entry.pending ? 'Pending change' : 'No pending change'}</td><td>${format(entry.approvedExtra ?? null)}</td><td>${esc(entry.note || '—')}</td></tr>`).join('')}</tbody>
      </table></div>` : '<p class="help">No scope changes recorded yet.</p>'}
    </section>`;
}

export function insightsPage(quotes, { esc, heading, money, num }) {
  const groups = serviceInsights(quotes);
  return heading('Job profitability', 'Learn from finished jobs before you price the next one.',
    '<a class="btn primary" href="#quotes">Review saved quotes</a>') +
    (groups.length ? groups.map(group => {
      const amount = value => money(value, group.currency);
      return `<section class="card form-card" style="margin-bottom:16px">
        <h2>${esc(group.name)} · ${esc(group.currency)}</h2>
        <p class="subtitle">${group.count} job${group.count === 1 ? '' : 's'} with final invoiced revenue and complete costs</p>
        <div class="fields">
          <div><p class="help">Revenue before tax</p><h3>${amount(group.revenue)}</h3></div>
          <div><p class="help">Profit after allocated costs</p><h3>${amount(group.profit)}</h3></div>
          <div><p class="help">Actual revenue-weighted margin</p><h3>${group.margin === null ? '—' : num(group.margin) + '%'}</h3></div>
          <div><p class="help">Jobs below target / losing money</p><h3>${group.belowTarget} / ${group.lossJobs}</h3></div>
          <div><p class="help">Average actual cost</p><h3>${amount(group.avgActualCost)}</h3></div>
          <div><p class="help">Average cost variance</p><h3>${amount(group.avgCostVariance)}</h3></div>
        </div>
        <div class="notice"><div><strong>Next similar job price reference: ${amount(group.referencePrice)}</strong><p class="help">Based on average recorded cost and the highest target margin of these jobs (${num(group.targetMargin)}%). Review the new scope, costs, contingency and market before quoting. ${group.count < 3 ? 'Small sample.' : ''}</p></div></div>
        <a class="btn secondary" href="#calculator">Price another job</a>
      </section>`;
    }).join('') : '<div class="card empty"><h2>Finish your first job review</h2><p>Open a saved quote, enter actual costs and the final invoiced amount. Similar jobs are grouped by service name and currency.</p><a class="btn primary" href="#quotes">Open saved quotes</a></div>');
}
