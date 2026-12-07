// The planner's quote, shared by Pricing (where it is put together) and Contact (where it travels with the inquiry).
// It travels in the URL, e.g. /contact/?services=logo-creation:2,photo-enhancement:10&rush=1
// (older links, ?services=a,b, still work: each counts once). Amounts are always worked out again from the
// published starting rates (the page's #rate-data), so the URL only says what was picked.

export const MAX_QTY = 99;
export const peso = (n) => `₱${Math.round(n).toLocaleString('en-PH')}`;
export const clampQty = (n) => Math.min(MAX_QTY, Math.max(1, Math.round(+n) || 1));

/** The rates, rush and deposit the page was built with. */
export const rateData = () => JSON.parse(document.getElementById('rate-data').textContent);

/** { items: [{ slug, qty }], rush } from a query string. */
export function readQuote(qs, rates) {
  const items = [];
  for (const part of (qs.get('services') || '').split(',')) {
    const [slug, q] = part.split(':');
    if (rates[slug] && !items.some((x) => x.slug === slug)) items.push({ slug, qty: clampQty(q ?? 1) });
  }
  return { items, rush: items.length > 0 && qs.get('rush') === '1' };
}

/** The query string for a quote (readable: services=logo-creation:2,video-editing:1&rush=1). */
export function quoteQuery({ items, rush }) {
  if (!items.length) return '';
  return `services=${items.map((x) => `${x.slug}:${x.qty}`).join(',')}${rush ? '&rush=1' : ''}`;
}

/** Each line, the rush fee, the total and the deposit, from the starting rates. */
export function priceQuote({ items, rush }, { rates, rushPct, depositPct }) {
  const lines = items.map((x) => ({ ...x, title: rates[x.slug].title, unit: rates[x.slug].unit, amount: rates[x.slug].from * x.qty }));
  const sub = lines.reduce((s, l) => s + l.amount, 0);
  const rushFee = rush ? Math.round((sub * rushPct) / 100) : 0;
  const total = sub + rushFee;
  return { items, lines, sub, rush, rushFee, total, deposit: Math.round((total * depositPct) / 100) };
}

/** The quote as plain text, for the email. */
export function quoteText(q, { rushPct, depositPct }) {
  return [
    'Planner estimate (starting rates):',
    ...q.lines.map((l) => `- ${l.title} × ${l.qty} (${l.unit}): ${peso(l.amount)}`),
    ...(q.rush ? [`- Rush, under 72 hours (+${rushPct}%): ${peso(q.rushFee)}`] : []),
    `Estimated starting total: ${peso(q.total)}`,
    `${depositPct}% deposit to book: ${peso(q.deposit)}`,
  ].join('\n');
}
