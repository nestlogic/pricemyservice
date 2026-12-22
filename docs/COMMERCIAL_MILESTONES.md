# PriceMyService commercial validation plan — 2026-12-21 CT

**Decision:** build and validate recurring customer value; launch and paid checkout are out of scope. Preserve restricted access, noindex, independent data and payment boundaries. Do not provision paid infrastructure.

## Evidence and hypotheses
- MIR NPH-021: 87/100 analyst opportunity score, medium confidence. Not a Google ranking, validated demand, or sales forecast.
- Initial segment: owner-operated US residential cleaning businesses. Job-to-job variation, uncounted time and overhead, discounts, unpaid scope changes and incomplete cost reviews can erode margins.
- Free calculators and low-cost spreadsheets are available. Test whether repeated quote and actual-profit review is worth paying for before building billing or a wider CRM.
- Existing $99 personalized setup inquiry and proposed $15/month recurring workspace are separate, unvalidated offers; neither is active billing.

## Prioritized backlog and acceptance criteria
| Order | Milestone | Acceptance / evidence |
|---|---|---|
| 1 | Price protection | Show break-even and target-margin pre-tax floors, discount room or required increase, one-extra-hour risk; editable examples for standard, deep, move-out and recurring cleaning. Tests and mobile smoke; no change to existing quote math. |
| 2 | Quote-to-profit workflow | Preserve original quote, record final invoice and actual costs, surface loss/variance and repeat-service references; show accepted share of decided quotes with draft/open excluded. No cash-receipt inference. |
| 3 | Commercial discovery | 15 owner conversations, 30 anonymized quote/actual comparisons, 3–5 nonbinding commitments to a $15/month test offer; targets rather than achieved outcomes. Test quote preparation time, missed costs, repeat usage, current substitutes and blockers. |
| 4 | Recoverable workspace | Validate backup recovery and portable export/import first. Design authenticated product-isolated sync through Factory only if research shows meaningful demand for durable cross-device access; require RLS, isolation tests and owner approval before provisioning. |
| 5 | Keyword validation | Cluster cleaning business pricing calculator, house cleaning estimate, deep cleaning pricing calculator, move-out cleaning estimate, recurring cleaning pricing, job costing calculator, service pricing calculator, estimate vs actual job costs, profit margin calculator and cleaning quote template. These are candidate intents, not verified volumes. Check demand, difficulty and conversion intent against existing research; use no paid/discretionary credits without authorization. Technical indexing waits for separate public release approval. |

## Discovery protocol
Ask what owners use now, walk through their last actual job (consented and anonymized; no names, addresses or emails in analytics), capture quoted and final pre-tax amounts, hours, loaded labor cost, direct and allocated overhead, approved scope changes and actual margin. Compare how long their existing workflow takes against PriceMyService, and whether they would use it on the next five jobs. Ask about actual prior spending and willingness to trial $15/month without collecting payment. Record declines and reasons. Count only real owner conversations and work records. Stop and reassess if few people repeat the workflow or agree to paid use. Do not expand to general contractor CRM, AI or invoicing without evidence.

## Engineering notes
Pricing risk scenario assumes each crew member needs one additional working hour at current rate and overhead allocation, with the same contingency percentage. Price floors are rounded up to cents and exclude tax; do not imply market competitiveness. Quote outcomes use current manual statuses, not a dated cohort, and acceptance excludes undecided quotes. Historical profitability is still browser-local. No product-specific Supabase or Stripe account was visible in connected inventory; no provisioning or payment changes. Public SEO audit remains blocked by SSO. No launch action.
