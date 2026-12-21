import { actualFields, compareJob } from './job-costs.mjs';

export function jobCostsPage(quote, { esc, heading, money, num }) {
  const recorded = quote.actuals ?? {};
  const { planned, actual, costVariance, marginVariance, belowCost, belowTarget, pendingScope } =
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
    ['Pre-tax job revenue', 'revenue'], ['Labor', 'labor'], ['Materials & supplies', 'materials'],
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
          <p class="help">Enter 0 if there was no approved extra revenue. Job revenue measures the value of work before tax. Use your payment records to verify cash collected. Deposits and tax are excluded from this comparison.</p>
          <label><input type="checkbox" name="pendingScope" ${recorded.pendingScope ? 'checked' : ''}> Scope change awaiting approval</label>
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
        ${actual.cost === null || actual.revenue === null ? '<p class="notice">Complete all actual costs and approved extra revenue to see actual profit and margin.</p>' : ''}
        ${actual.revenue === 0 ? '<p class="notice">Margin is undefined at zero revenue.</p>' : ''}
        ${belowCost ? '<p class="notice danger">Actual job costs exceed recorded pre-tax revenue.</p>' : ''}
        ${belowTarget ? `<p class="notice warning">Actual margin is below your ${num(Number(quote.draft.margin))}% target.</p>` : ''}
        ${pendingScope ? '<p class="notice warning">A scope change is awaiting approval. Include only approved extras in revenue.</p>' : ''}
      </section>
    </div>`;
}
