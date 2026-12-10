// Reads a shop receipt: turns the text the phone found in a photo into a list of things bought.
//
// The phone's text reader (Google ML Kit, on the phone itself) gives back lines of text with
// their position. Item names and prices often come back as separate pieces, so we put pieces at
// the same height back together into rows, then keep the rows that end in a price and look like
// a product. Totals, payments, offers and loyalty lines are skipped. Nothing here uses the network.

const PRICE_END = /(-?\s?£?\s?\d{1,4}[.,]\d{2})\s*(?:[A-Z]{1,2}|\*|#)?\s*$/;

// Rows that are never products.
const NOT_ITEMS = new RegExp([
  'sub ?-?total', '\\btotal', 'balance', '\\bchange\\b', '\\bcash\\b', '\\bcard\\b', '\\bvisa\\b', 'master ?card',
  'maestro', '\\bamex\\b', '\\bdebit\\b', '\\bcredit\\b', 'contactless', 'apple ?pay', 'google ?pay', '\\bpaid\\b',
  'payment', 'tender', '\\bauth', 'merchant', 'terminal', '\\bvat\\b', '\\btax\\b', 'clubcard', 'nectar',
  'more card', '\\bpoints?\\b', 'saving', 'you saved', '\\bsaved\\b', 'discount', 'promotion', '\\bpromo\\b',
  '\\boffer\\b', 'multi ?buy', '\\bdeal\\b', 'coupon', 'voucher', 'refund', 'price match',
  'aldi price', 'lidl plus', 'thank', 'receipt', '\\bitems?\\b', '\\bqty\\b', 'carrier bag',
  'bag for life', 'deposit', 'cashback', 'gift ?card', 'rounding', '\\btel\\b', 'www\\.', '\\.co\\.uk', '\\.com',
  '@', '/kg', '/each', 'per kg', '\\bea\\b',
].join('|'), 'i');

/** The UK shops we recognise, and how their own-brand products start on a receipt. */
export const SHOPS = [
  { name: 'Tesco', find: /\btesco\b/i, own: /^(tesco|tsco)\b\s*/i },
  { name: "Sainsbury's", find: /sainsbury/i, own: /^(sainsbury'?s?|js)\b\s*/i },
  { name: 'Asda', find: /\basda\b/i, own: /^asda\b\s*/i },
  { name: 'Morrisons', find: /morrisons/i, own: /^(morrisons|m\s?savers)\b\s*/i },
  { name: 'Aldi', find: /\baldi\b/i, own: null },
  { name: 'Lidl', find: /\blidl\b/i, own: null },
  { name: 'Co-op', find: /\bco-?op\b|co-?operative/i, own: /^(co-?op)\b\s*/i },
  { name: 'Waitrose', find: /waitrose/i, own: /^((essential\s)?waitrose|ess\s?wtr|wtr)\b\s*/i },
  { name: 'M&S', find: /marks\s*(&|and)\s*spencer|\bm\s?&\s?s\b/i, own: /^(m\s?&\s?s|ms)\b\s*/i },
  { name: 'Iceland', find: /\biceland\b/i, own: /^iceland\b\s*/i },
  { name: 'Boots', find: /\bboots\b/i, own: /^boots\b\s*/i },
  { name: 'Superdrug', find: /superdrug/i, own: /^superdrug\b\s*/i },
  { name: 'Home Bargains', find: /home\s*bargains/i, own: null },
  { name: 'B&M', find: /\bb\s?&\s?m\b/i, own: null },
  { name: 'Poundland', find: /poundland/i, own: null },
  { name: 'Farmfoods', find: /farmfoods/i, own: null },
  { name: 'Spar', find: /\bspar\b/i, own: /^spar\b\s*/i },
  { name: 'Costco', find: /costco/i, own: null },
  { name: 'Savers', find: /\bsavers\b/i, own: null },
  { name: 'Wilko', find: /\bwilko\b/i, own: null },
];

// Short forms UK tills often print, expanded so names match recall notices better.
const SHORT_FORMS = {
  whl: 'whole', skm: 'skimmed', skmd: 'skimmed', sskm: 'semi skimmed', mlk: 'milk', chkn: 'chicken',
  chckn: 'chicken', chick: 'chicken', brst: 'breast', brd: 'bread', wht: 'white', whlml: 'wholemeal',
  wmeal: 'wholemeal', choc: 'chocolate', bisc: 'biscuits', biscs: 'biscuits', yog: 'yogurt', yogh: 'yogurt',
  yghrt: 'yogurt', ygt: 'yogurt', chs: 'cheese', ched: 'cheddar', btr: 'butter', sprd: 'spread',
  org: 'organic', bns: 'beans', toms: 'tomatoes', pots: 'potatoes', saus: 'sausages', veg: 'vegetables',
  strwb: 'strawberries', bans: 'bananas', jce: 'juice', sqsh: 'squash', crsps: 'crisps', pzza: 'pizza',
  spag: 'spaghetti', ndls: 'noodles', crl: 'cereal', flks: 'flakes', prdg: 'porridge', grnla: 'granola',
  bby: 'baby', frmla: 'formula', napp: 'nappies', napps: 'nappies', wps: 'wipes', shmp: 'shampoo',
  cond: 'conditioner', wshng: 'washing', lqd: 'liquid', pwdr: 'powder', tblts: 'tablets', tabs: 'tablets',
  btry: 'batteries', btrs: 'batteries', chrgr: 'charger', pk: 'pack', ltr: 'litre', lt: 'litre',
  frzn: 'frozen', fz: 'frozen', smkd: 'smoked', unsmkd: 'unsmoked', sld: 'salad', sndwch: 'sandwich',
  sw: 'sweet', pnut: 'peanut', pnt: 'peanut', bttr: 'butter', crm: 'cream', dbl: 'double', sngl: 'single',
  grk: 'greek', strw: 'strawberry', rasp: 'raspberry', vnla: 'vanilla', icecrm: 'ice cream', mnce: 'mince',
  bf: 'beef', lmb: 'lamb', prk: 'pork', fsh: 'fish', slmn: 'salmon', tna: 'tuna', rce: 'rice', psta: 'pasta',
};

// Sizes printed as one word: "4PT" -> "4 pint", "500G" -> "500g".
const SIZE = /^(\d+(?:\.\d+)?)(pt|pts|pint|pints|ltr|lt|l|ml|cl|g|kg|pk|x)$/i;
const SIZE_WORD = { pt: 'pint', pts: 'pint', pint: 'pint', pints: 'pint', ltr: 'litre', lt: 'litre', l: 'litre', pk: 'pack', x: 'pack' };

function corners(line) {
  const p = line.cornerPoints;
  return Array.isArray(p) && p.length >= 2 && p[0] && p[1] ? p : null;
}

/** The text lines from an ML Kit result, each with its position (lines without one are dropped). */
export function linesFrom(result) {
  const out = [];
  for (const block of (result && result.blocks) || []) {
    for (const line of block.lines || []) {
      const f = line.frame;
      const text = String(line.text || '').trim();
      if (!text || !f || !(f.height > 0)) continue;
      out.push({ text, left: f.left, top: f.top, width: f.width, height: f.height, corners: corners(line) });
    }
  }
  return out;
}

function median(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/**
 * Puts text at the same height on the receipt back together into rows, top to bottom.
 * Copes with a slightly tilted photo by measuring the tilt of the lines first.
 */
export function rowsFrom(lines) {
  const angles = lines
    .map((l) => l.corners)
    .filter(Boolean)
    .map((p) => Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x))
    .filter((a) => Math.abs(a) < 0.35);
  const tilt = median(angles);
  const sin = Math.sin(tilt);
  const cos = Math.cos(tilt);

  const placed = lines.map((l) => {
    // With all four corners we know the line's true centre and height, even when tilted.
    const c = l.corners && l.corners.length >= 4 ? l.corners : null;
    const cx = c ? (c[0].x + c[1].x + c[2].x + c[3].x) / 4 : l.left + l.width / 2;
    const cy = c ? (c[0].y + c[1].y + c[2].y + c[3].y) / 4 : l.top + l.height / 2;
    const height = c ? Math.hypot(c[3].x - c[0].x, c[3].y - c[0].y) || l.height : l.height;
    return { ...l, height, x: cx * cos + cy * sin, y: -cx * sin + cy * cos };
  }).sort((a, b) => a.y - b.y);

  const rows = [];
  for (const l of placed) {
    const row = rows.find((r) => Math.abs(r.y - l.y) < 0.55 * Math.max(r.height, l.height));
    if (row) {
      row.parts.push(l);
      row.y = (row.y * (row.parts.length - 1) + l.y) / row.parts.length;
      row.height = Math.max(row.height, l.height);
    } else {
      rows.push({ y: l.y, height: l.height, parts: [l] });
    }
  }
  return rows
    .sort((a, b) => a.y - b.y)
    .map((r) => r.parts.sort((a, b) => a.x - b.x).map((p) => p.text).join('  ').replace(/\s{3,}/g, '  ').trim());
}

/** Which shop the receipt is from, by its name near the top (or anywhere), or null. */
export function shopFrom(rows) {
  const top = rows.slice(0, Math.max(6, Math.ceil(rows.length / 4))).join('\n');
  const all = rows.join('\n');
  const found = SHOPS.find((s) => s.find.test(top)) || SHOPS.find((s) => s.find.test(all));
  return found ? found.name : null;
}

function tidyWord(word) {
  const lower = word.toLowerCase();
  const size = lower.match(SIZE);
  if (size) {
    const unit = SIZE_WORD[size[2]] || size[2];
    return unit.length <= 2 ? `${size[1]}${unit}` : `${size[1]} ${unit}`;
  }
  const long = SHORT_FORMS[lower.replace(/[^a-z]/g, '')];
  const text = long || lower;
  if (/^\d/.test(text)) return text;
  return text.replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
}

/** Turns till text like "TSCO WHL MLK 4PT" into something readable like "Whole Milk 4 pint". */
export function tidyName(text) {
  return text
    .replace(/[*#_|]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map(tidyWord)
    .join(' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function key(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * The items on a receipt: { shop, items: [{ name, brand, price, qty, sure }] }.
 * `sure` is false for guesses (when no prices could be lined up), which start unticked.
 */
export function readReceipt(result) {
  const rows = rowsFrom(linesFrom(result));
  const shop = shopFrom(rows);
  const own = (SHOPS.find((s) => s.name === shop) || {}).own || null;
  const items = [];

  const add = (rawName, price, sure) => {
    let name = rawName.replace(/^\s*(\d{1,2})\s*[xX@]\s+/, '');
    const qty = rawName === name ? 1 : Number(rawName.match(/^\s*(\d{1,2})/)[1]) || 1;
    let brand = null;
    if (own && own.test(name)) {
      name = name.replace(own, '');
      brand = shop;
    }
    name = tidyName(name);
    const letters = (name.match(/[a-z]/gi) || []).length;
    if (letters < 3 || name.length > 60) return;
    const existing = items.find((i) => key(i.name) === key(name) && i.brand === brand);
    if (existing) { existing.qty += qty; return; }
    items.push({ name, brand, price, qty, sure });
  };

  let ended = false;
  for (const row of rows) {
    if (/\b(sub ?-?total|total|balance due|amount due|to pay)\b/i.test(row)) { ended = items.length > 0; continue; }
    if (ended) continue;
    const m = row.match(PRICE_END);
    if (!m || m[1].includes('-')) continue;
    const name = row.slice(0, m.index).trim();
    if (!name || NOT_ITEMS.test(name)) continue;
    if (/^[\d\s.,:/£-]+$/.test(name)) continue;
    add(name, m[1].replace(/\s/g, '').replace(',', '.').replace(/^(\d)/, '£$1'), true);
  }

  // No prices lined up (an unusual layout or a very tilted photo): offer the wordy lines as
  // guesses, unticked, so the person can still pick the ones that are products.
  if (!items.length) {
    for (const row of rows) {
      const text = row.replace(PRICE_END, '').trim();
      if (!text || NOT_ITEMS.test(text) || SHOPS.some((s) => s.find.test(text))) continue;
      const words = text.split(/\s+/).filter((w) => /[a-z]{2,}/i.test(w));
      if (words.length < 2 || /\d{4,}/.test(text)) continue;
      add(text, null, false);
      if (items.length >= 40) break;
    }
  }

  return { shop, items };
}

/** Whether an item from a receipt is already in the cupboard (same name and brand, ignoring case). */
export function alreadyInCupboard(item, cupboard) {
  return (cupboard || []).some((c) => key(c.name) === key(item.name) && key(c.brand || '') === key(item.brand || ''));
}
