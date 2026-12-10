// Recall history and refund helper (Premium).
//
// When someone taps "I have this" on a recall, we keep enough of the notice to help them later,
// even after it drops out of the recent list. The helper turns the notice's own advice into
// clear steps and a ready-written message for the shop or maker. When it's sorted, they say how
// (refund, replacement, thrown away...) and it moves to their history. All of this stays on the phone.

export const OUTCOMES = [
  { key: 'refund', label: 'Got a refund', icon: 'cash-outline' },
  { key: 'replaced', label: 'Got a replacement or repair', icon: 'swap-horizontal-outline' },
  { key: 'binned', label: 'Threw it away', icon: 'trash-outline' },
  { key: 'other', label: 'Sorted another way', icon: 'checkmark-done-outline' },
];

export const outcomeLabel = (key) => (OUTCOMES.find((o) => o.key === key) || {}).label || 'Sorted';

/** What to keep from a recall when someone says they have it. */
export function flagFor(recall, itemName = null, now = new Date()) {
  const product = (recall.products || []).find((p) => p && p.name) || null;
  return {
    recallId: recall.id,
    title: recall.title,
    at: now.toISOString(),
    source: recall.source || null,
    sourceUrl: recall.sourceUrl || null,
    publishedAt: recall.publishedAt || null,
    advice: recall.advice || null,
    businesses: (recall.businesses || []).slice(0, 4),
    productName: itemName || (product ? product.name : null),
  };
}

/** A flag filled in from the full recall where the flag itself was saved before we kept details. */
export function withDetails(flag, recall) {
  if (!recall) return flag;
  const full = flagFor(recall, flag.productName, new Date(flag.at || Date.now()));
  const out = { ...full };
  for (const [k, v] of Object.entries(flag)) if (v != null && !(Array.isArray(v) && !v.length)) out[k] = v;
  return out;
}

const has = (text, re) => !!text && re.test(text);

/**
 * Plain steps for sorting out a recall, built from the notice's own advice.
 * We never promise a refund the notice doesn't mention; the official notice always comes first.
 */
export function refundSteps(flag) {
  const advice = flag.advice || '';
  const steps = [];
  const medicine = flag.source === 'mhra' || flag.source === 'vmd';
  const refund = has(advice, /refund|money back|reimburse/i);
  const giveBack = has(advice, /return (it|them|the (product|item|affected))|take (it|them) back|bring (it|them) back|return to (the )?(store|shop|place)/i);
  const noReceipt = has(advice, /(with or )?without (a |the )?receipt|no receipt|receipt is not (needed|required)/i);
  const stopUse = has(advice, /do not (eat|drink|use|consume|feed|give|take|wear|charge|plug)|stop using|should not be (eaten|used|consumed)/i);

  if (medicine) {
    steps.push('Don\'t stop taking a medicine you\'ve been prescribed without talking to your pharmacist, GP or vet first. Many medicine recalls only affect pharmacies, so check the notice.');
  } else if (stopUse || !advice) {
    steps.push('Stop using it, and keep it away from children and pets until it\'s sorted.');
  }
  steps.push('Check the batch code, best before or model number on your product against the notice. If yours doesn\'t match, it isn\'t affected.');
  if (refund || giveBack) {
    steps.push(`Take it back to the shop where you bought it${refund ? ' for a refund' : ''}${noReceipt ? '. The notice says you don\'t need a receipt' : ''}.`);
  } else if (medicine) {
    steps.push('Take it back to the pharmacy or vet that supplied it, and ask what to do.');
  } else if (advice) {
    steps.push('Do what the notice says under "What to do". It may ask you to return it, get it repaired or contact the maker.');
  } else {
    steps.push('Contact the shop where you bought it, or the maker, and ask for a refund or replacement.');
  }
  steps.push('If the shop can\'t help, send the message below to the maker or seller named in the notice.');
  steps.push('Keep the product (or a photo of its label) until you\'ve been refunded.');
  return steps;
}

function formatDay(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/** A ready-written message asking the shop or maker for a refund. */
export function refundMessage(flag, { product, shop, bought, batch } = {}) {
  const what = (product || flag.productName || 'a product').trim();
  const lines = ['Hello,', ''];
  const when = flag.publishedAt ? formatDay(flag.publishedAt) : null;
  lines.push(`I bought ${what}, which has been recalled: "${flag.title}"${when ? ` (${when})` : ''}.`);
  if (flag.sourceUrl) lines.push(`Recall notice: ${flag.sourceUrl}`);
  lines.push('');
  const facts = [];
  if (shop && shop.trim()) facts.push(`I bought it from ${shop.trim()}${bought && bought.trim() ? ` on ${bought.trim()}` : ''}.`);
  else if (bought && bought.trim()) facts.push(`I bought it on ${bought.trim()}.`);
  if (batch && batch.trim()) facts.push(`The batch code on my product is ${batch.trim()}.`);
  if (facts.length) lines.push(...facts, '');
  lines.push('Please could you let me know how to get a refund or replacement.', '', 'Thank you');
  return lines.join('\n');
}

/** The changes that mark a recall as sorted and move it into the history. */
export function sortFlag(prefs, recallId, outcome, amount = null, now = new Date()) {
  const flagged = prefs.flagged || [];
  const flag = flagged.find((f) => f.recallId === recallId);
  if (!flag) return {};
  const money = outcome === 'refund' && Number(amount) > 0 ? Math.round(Number(amount) * 100) / 100 : null;
  const entry = { ...flag, outcome: outcome || 'other', amount: money, sortedAt: now.toISOString() };
  return {
    flagged: flagged.filter((f) => f.recallId !== recallId),
    history: [entry, ...(prefs.history || []).filter((h) => h.recallId !== recallId)],
  };
}

/** Puts a sorted recall back on the "To sort out" list. */
export function reopenFlag(prefs, recallId) {
  const entry = (prefs.history || []).find((h) => h.recallId === recallId);
  if (!entry) return {};
  const { outcome, amount, sortedAt, ...flag } = entry; // eslint-disable-line no-unused-vars
  return {
    history: prefs.history.filter((h) => h.recallId !== recallId),
    flagged: [flag, ...(prefs.flagged || []).filter((f) => f.recallId !== recallId)],
  };
}

/** Totals for the top of the history: how many sorted, and money back. */
export function historyTotals(history) {
  const list = history || [];
  const pence = list.reduce((sum, h) => sum + (h.outcome === 'refund' && h.amount ? Math.round(h.amount * 100) : 0), 0);
  return { sorted: list.length, refunds: list.filter((h) => h.outcome === 'refund').length, moneyBack: pence / 100 };
}

/** Parses "£4.50", "4.5" or "4" into pounds, or null. */
export function parseAmount(text) {
  const m = String(text || '').replace(/[£,\s]/g, '').match(/^\d{1,5}(\.\d{1,2})?$/);
  return m ? Number(m[0]) : null;
}

export const pounds = (n) => `£${(Number(n) || 0).toFixed(2)}`;
