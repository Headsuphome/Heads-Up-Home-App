import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  flagFor, historyTotals, outcomeLabel, parseAmount, pounds, refundMessage, refundSteps, reopenFlag, sortFlag, withDetails,
} from '../src/refund.js';

const now = new Date('2026-12-10T20:00:00Z');

const recall = {
  id: 'fsa-123',
  source: 'fsa',
  title: 'Tesco recalls Tesco Whole Milk because of possible contamination',
  advice: 'If you have bought the above product do not drink it. Instead, return it to the store from where it was bought for a full refund (with or without a receipt).',
  businesses: ['Tesco'],
  sourceUrl: 'https://www.food.gov.uk/news-alerts/alert/fsa-prin-123',
  publishedAt: '2026-12-08T10:00:00Z',
  products: [{ name: 'Tesco Whole Milk 4 pints', batchCodes: [] }],
};

test('keeps what the helper needs when someone has a recalled product', () => {
  const flag = flagFor(recall, 'Whole Milk 4 pint', now);
  assert.equal(flag.recallId, 'fsa-123');
  assert.equal(flag.productName, 'Whole Milk 4 pint');
  assert.equal(flag.at, now.toISOString());
  assert.deepEqual(flag.businesses, ['Tesco']);
  assert.equal(flagFor(recall, null, now).productName, 'Tesco Whole Milk 4 pints');
  // Older flags saved only a title: fill the rest from the recall, keeping what was there.
  const old = { recallId: 'fsa-123', title: 'Old title', at: '2026-11-01T00:00:00Z' };
  const filled = withDetails(old, recall);
  assert.equal(filled.title, 'Old title');
  assert.equal(filled.advice, recall.advice);
  assert.equal(filled.at, '2026-11-01T00:00:00Z');
  assert.equal(withDetails(old, null), old);
});

test('turns the notice\'s advice into steps, promising only what it says', () => {
  const steps = refundSteps(flagFor(recall, null, now));
  assert.match(steps[0], /Stop using it/);
  assert.ok(steps.some((s) => /back to the shop where you bought it for a refund\. The notice says you don't need a receipt/.test(s)));

  const opss = refundSteps({ source: 'opss', advice: 'Owners should contact the manufacturer for a free repair.' });
  assert.ok(opss.some((s) => /What to do/.test(s)));
  assert.ok(!opss.some((s) => /for a refund/.test(s)), 'no refund promised when the notice doesn\'t mention one');

  const med = refundSteps({ source: 'mhra', advice: 'Pharmacies should quarantine stock.' });
  assert.match(med[0], /pharmacist, GP or vet/);
  assert.ok(med.some((s) => /pharmacy or vet/.test(s)) || med.some((s) => /What to do/.test(s)));

  const none = refundSteps({ source: 'eu', advice: null });
  assert.match(none[0], /Stop using it/);
  assert.ok(none.some((s) => /ask for a refund or replacement/.test(s)));
});

test('writes a ready-to-send message', () => {
  const flag = flagFor(recall, 'Whole Milk 4 pint', now);
  const msg = refundMessage(flag, { shop: 'Tesco Leeds Extra', bought: '6 December', batch: 'L2345' });
  assert.match(msg, /I bought Whole Milk 4 pint, which has been recalled: "Tesco recalls/);
  assert.match(msg, /\(8 December 2026\)/);
  assert.match(msg, /Recall notice: https:\/\/www\.food\.gov\.uk/);
  assert.match(msg, /I bought it from Tesco Leeds Extra on 6 December\./);
  assert.match(msg, /batch code on my product is L2345/);
  const bare = refundMessage({ title: 'X recalled', productName: null });
  assert.match(bare, /I bought a product, which has been recalled: "X recalled"\./);
  assert.doesNotMatch(bare, /batch|bought it from/);
});

test('moves a sorted recall into the history, and back again', () => {
  const prefs = { flagged: [flagFor(recall, null, now), { recallId: 'other', title: 'Other' }], history: [] };
  const sorted = sortFlag(prefs, 'fsa-123', 'refund', '2.10', now);
  assert.deepEqual(sorted.flagged.map((f) => f.recallId), ['other']);
  assert.equal(sorted.history[0].outcome, 'refund');
  assert.equal(sorted.history[0].amount, 2.1);
  assert.equal(sorted.history[0].sortedAt, now.toISOString());
  assert.deepEqual(sortFlag(prefs, 'missing', 'refund'), {});
  const binned = sortFlag(prefs, 'fsa-123', 'binned', 5, now);
  assert.equal(binned.history[0].amount, null, 'money back only counts for refunds');

  const after = { ...prefs, ...sorted };
  const back = reopenFlag(after, 'fsa-123');
  assert.deepEqual(back.history, []);
  assert.equal(back.flagged[0].recallId, 'fsa-123');
  assert.equal(back.flagged[0].outcome, undefined);
});

test('adds up the history', () => {
  const totals = historyTotals([
    { outcome: 'refund', amount: 2.1 },
    { outcome: 'refund', amount: 0.2 },
    { outcome: 'binned', amount: null },
  ]);
  assert.deepEqual(totals, { sorted: 3, refunds: 2, moneyBack: 2.3 });
  assert.deepEqual(historyTotals(undefined), { sorted: 0, refunds: 0, moneyBack: 0 });
  assert.equal(pounds(2.3), '£2.30');
  assert.equal(parseAmount('£4.5'), 4.5);
  assert.equal(parseAmount('12'), 12);
  assert.equal(parseAmount('abc'), null);
  assert.equal(outcomeLabel('replaced'), 'Got a replacement or repair');
});
