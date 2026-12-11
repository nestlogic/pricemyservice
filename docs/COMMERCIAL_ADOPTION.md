# Commercial adoption pilot — PriceMyService
Factory baseline: NestLogic Product Factory v0.5, main commit 22517128ca26e1d3b33243209bdcab14f91e7090.
Strategy: retain deterministic browser-only calculator; do not rewrite or introduce auth, AI, billing or engagement backend before evidence of need. First adoption is the Factory commercial launch discipline and regression gate, not backend module integration. Existing $99 proposed setup offer becomes a customer-facing inquiry with manual written scope and external invoice. Owner approval required before accepting payment. No live checkout. No production deployment by this PR.

## Pilot measurement
Record actual engineering minutes for offer change, review and deployment; compare to a documented prior baseline (not yet available). Track 10 qualified prospects, 5 conversations, 3 completed pricing demos, 1 paid pilot as targets, not actual results. Maintain a private owner-controlled record of contact consent, date, stage, amount collected, refunds, delivery hours, direct costs and quote preparation time before/after. Do not store customer identifiers in Core. Contribution = collected revenue minus refunds, payment fees, direct delivery costs; report founder delivery hours separately. Verify actual receipt, not a checkout redirect. No public claims without evidence.

## Adoption gate
# Launch gate
- Problem, target customer, paid offer and evidence of demand documented.
- Define at least one measurable outcome against the operating charter.
- Product-specific auth and RLS tested; no public privileged credentials.
- Billing, cancellation, refund and trial flows verified; no fake payments.
- AI data minimization, output evaluation and human review where needed.
- Legal entity and product-specific terms, privacy and cookie notices reviewed.
- Independent product database; no customer content in Core telemetry.
- Tests, accessibility, mobile experience, production smoke and rollback checked.
- Acquisition channel, conversion and contribution margin measurement established.


For this pilot, auth/RLS, integrated billing and AI are not applicable to the browser-only calculator; validate browser-local storage, quote export, legal disclosure, external invoicing, cancellation/refund terms, contact mailbox and hosting access instead. Review existing access protection/noindex; retain until owner approves broader release. Verify mobile and desktop calculator, quote and offer, mailto, backup and clear-data. Do not promise a delivery date or guarantee profit. Review privacy and product-specific terms with counsel before accepting payments. Once real demand warrants accounts, sync, paid access or notifications, reuse the corresponding Factory module in a separate backend and perform live integration/security tests.