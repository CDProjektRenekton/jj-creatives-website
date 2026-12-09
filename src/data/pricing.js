// Packages, starting rates and policies, kept in src/content/pricing.json (admin → Services & pricing).
// ⚠️ THE STARTING RATES AND POLICIES ARE EDITABLE DEFAULTS — CONFIRM THEM BEFORE SHARING THE SITE.
// They were set as reasonable Philippine-market starting points, not taken from JJ Creatives' own rate card.
// In the budget notes, {deposit} and {rush} stand for the two percentages.
import data from '../content/pricing.json' with { type: 'json' };

export const { currency, packages, rates, rushPct, depositPct } = data;
export const budgetNotes = data.budgetNotes.map((n) => ({ ...n, text: n.text.replaceAll('{deposit}', depositPct).replaceAll('{rush}', rushPct) }));

export const fmt = (n) => `${currency}${n.toLocaleString('en-PH')}`;
