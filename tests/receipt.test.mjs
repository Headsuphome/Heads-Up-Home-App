import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alreadyInCupboard, readReceipt, rowsFrom, linesFrom, shopFrom, tidyName } from '../src/receipt.js';

// Builds a fake ML Kit result. Each row is [left text, right text]; names sit on the left and
// prices on the right as separate blocks, the way the text reader usually returns them.
// `tilt` (radians) rotates the page a little, like a photo taken at a slight angle.
function fakeScan(rows, { tilt = 0, lineHeight = 30, gap = 14, width = 900 } = {}) {
  const left = { text: '', lines: [] };
  const right = { text: '', lines: [] };
  const sin = Math.sin(tilt);
  const cos = Math.cos(tilt);
  const place = (x, y, w, text) => {
    const pts = [[x, y], [x + w, y], [x + w, y + lineHeight], [x, y + lineHeight]]
      .map(([px, py]) => ({ x: px * cos - py * sin, y: px * sin + py * cos }));
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return {
      text,
      frame: { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) },
      cornerPoints: pts,
      elements: [],
    };
  };
  rows.forEach(([a, b], i) => {
    const y = 40 + i * (lineHeight + gap);
    if (a) left.lines.push(place(40, y, a.length * 14, a));
    if (b) right.lines.push(place(width - 40 - b.length * 14, y, b.length * 14, b));
  });
  return { text: '', blocks: [left, right] };
}

const TESCO = [
  ['TESCO', null],
  ['Tesco Stores Ltd', null],
  ['Leeds Extra  Tel 0345 677 9000', null],
  ['VAT NO: 220 4302 31', null],
  ['TESCO WHL MLK 4PT', '£1.65'],
  ['HEINZ BEANZ 415G', '£1.40'],
  ['TESCO WHL MLK 4PT', '£1.65'],
  ['2 X COW&GATE BBY RICE', '£3.00'],
  ['0.512 kg @ £1.20/kg', null],
  ['BANANAS LOOSE', '£0.61'],
  ['CLUBCARD PRICE', '-£0.75'],
  ['CARRIER BAG', '£0.10'],
  ['TOTAL', '£8.06'],
  ['VISA DEBIT', '£8.06'],
  ['CHANGE DUE', '£0.00'],
  ['Clubcard points this visit 8', null],
  ['THANK YOU FOR SHOPPING', null],
];

test('finds the items on a straight photo of a receipt', () => {
  const { shop, items } = readReceipt(fakeScan(TESCO));
  assert.equal(shop, 'Tesco');
  assert.deepEqual(items.map((i) => [i.name, i.brand, i.qty]), [
    ['Whole Milk 4 pint', 'Tesco', 2],
    ['Heinz Beanz 415g', null, 1],
    ['Cow&gate Baby Rice', null, 2],
    ['Bananas Loose', null, 1],
  ]);
  assert.ok(items.every((i) => i.sure));
  assert.equal(items[1].price, '£1.40');
});

test('copes with a tilted photo', () => {
  for (const tilt of [0.05, -0.08, 0.2]) {
    const { items } = readReceipt(fakeScan(TESCO, { tilt }));
    assert.deepEqual(items.map((i) => i.name), ['Whole Milk 4 pint', 'Heinz Beanz 415g', 'Cow&gate Baby Rice', 'Bananas Loose'], `tilt ${tilt}`);
  }
});

test('puts names and prices at the same height back together', () => {
  const rows = rowsFrom(linesFrom(fakeScan([['APPLES', '1.20'], ['PEARS', '0.90']])));
  assert.deepEqual(rows, ['APPLES  1.20', 'PEARS  0.90']);
});

test('reads prices without a pound sign and with VAT letters', () => {
  const { items } = readReceipt(fakeScan([
    ['SAINSBURYS', null],
    ['JS SEMI SKMD MLK 2L', '1.45 A'],
    ['PAMPERS NAPPIES SIZE 4', '9.00 B'],
    ['BALANCE DUE', '10.45'],
  ]));
  assert.deepEqual(items.map((i) => [i.name, i.brand, i.price]), [
    ['Semi Skimmed Milk 2 litre', "Sainsbury's", '£1.45'],
    ['Pampers Nappies Size 4', null, '£9.00'],
  ]);
});

test('offers unticked guesses when no prices line up', () => {
  const { items } = readReceipt({
    text: '',
    blocks: [{ lines: [
      { text: 'ALDI STORES', frame: { left: 0, top: 0, width: 200, height: 30 } },
      { text: 'Organic Baby Porridge Oats', frame: { left: 0, top: 50, width: 400, height: 30 } },
      { text: 'Phone charger cable', frame: { left: 0, top: 100, width: 400, height: 30 } },
      { text: 'Thank you', frame: { left: 0, top: 150, width: 200, height: 30 } },
    ] }],
  });
  assert.deepEqual(items.map((i) => [i.name, i.sure]), [
    ['Organic Baby Porridge Oats', false],
    ['Phone Charger Cable', false],
  ]);
});

test('tidies till abbreviations', () => {
  assert.equal(tidyName('CHKN BRST 500G'), 'Chicken Breast 500g');
  assert.equal(tidyName('ORG GRK YOG 1KG*'), 'Organic Greek Yogurt 1kg');
  assert.equal(tidyName('WASHING TBLTS 30PK'), 'Washing Tablets 30 pack');
});

test('spots the shop and items already in the cupboard', () => {
  assert.equal(shopFrom(['M&S Simply Food', 'ITEM 1.00']), 'M&S');
  assert.equal(shopFrom(['Some corner shop']), null);
  const cupboard = [{ name: 'Whole milk 4 pint', brand: 'Tesco' }];
  assert.equal(alreadyInCupboard({ name: 'Whole Milk 4 pint', brand: 'Tesco' }, cupboard), true);
  assert.equal(alreadyInCupboard({ name: 'Whole Milk 4 pint', brand: null }, cupboard), false);
  assert.deepEqual(readReceipt(null), { shop: null, items: [] });
});
