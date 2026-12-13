// Second-hand checker (Premium): check a pram, car seat, toy or charger for recalls before buying
// it second-hand, with a short list of things to check for that kind of item.

const GENERAL = [
  'Ask for the exact model number, then check it on the label matches any recall below.',
  'Check nothing is cracked, bent, worn or missing, and that the instructions come with it.',
  'Ask whether it has ever been repaired or changed.',
];

export const ITEM_TYPES = [
  {
    key: 'pram', label: 'Pram or pushchair', icon: 'cart-outline',
    hints: ['pram', 'pushchair', 'buggy', 'stroller', 'travel system', 'carrycot'],
    checks: ['Check the brakes hold, and that the frame locks open firmly and can\'t fold by accident.', 'Check the harness and buckles work properly.'],
  },
  {
    key: 'carseat', label: 'Car seat', icon: 'car-outline',
    hints: ['car seat', 'booster', 'isofix'],
    checks: [
      'Only buy a second-hand car seat if you know its full history. A seat that has been in a crash can be damaged in ways you can\'t see.',
      'Check it suits your child\'s height or weight, and fits your car.',
      'Check the harness, buckle and adjusters work smoothly.',
    ],
  },
  {
    key: 'cot', label: 'Cot, crib or Moses basket', icon: 'bed-outline',
    hints: ['cot', 'crib', 'moses basket', 'bassinet', 'bedside', 'sleeper', 'travel cot'],
    checks: ['A new mattress is best. It should fit snugly, with no gaps around the edges.', 'Check the sides and bars are secure, with no loose or missing parts.'],
  },
  {
    key: 'seat', label: 'Highchair, bouncer or walker', icon: 'restaurant-outline',
    hints: ['high chair', 'highchair', 'bouncer', 'rocker', 'baby walker', 'swing'],
    checks: ['Check it has a working harness, and stands steady without wobbling.'],
  },
  {
    key: 'carrier', label: 'Baby carrier or sling', icon: 'body-outline',
    hints: ['carrier', 'sling'],
    checks: ['Check the straps, buckles and stitching for wear or fraying.'],
  },
  {
    key: 'toy', label: 'Toy', icon: 'happy-outline',
    hints: ['toy', 'doll', 'teddy', 'rattle', 'figure', 'slime'],
    checks: ['Check for small or loose parts that could come off, especially for children under 3.', 'For toys with batteries, check the battery cover is held shut with a screw.'],
  },
  {
    key: 'electrical', label: 'Charger, heater or other electrical', icon: 'flash-outline',
    hints: ['charger', 'adapter', 'heater', 'battery', 'power bank', 'e-bike', 'e-scooter', 'hair'],
    checks: ['Ask for the original charger. Cheap copies can be a fire risk.', 'Check the plug and cable aren\'t damaged, and look for a UKCA or CE mark.'],
  },
  { key: 'other', label: 'Something else', icon: 'cube-outline', hints: [], checks: [] },
];

export const itemType = (key) => ITEM_TYPES.find((t) => t.key === key) || ITEM_TYPES[ITEM_TYPES.length - 1];

/** The things to check before buying, most important first. */
export function checksFor(key) {
  const t = itemType(key);
  return [...t.checks, ...GENERAL];
}

/** Search words from what the person typed: letters and numbers only, at least 2 characters, at most 4 words. */
export function wordsFrom(...parts) {
  const seen = new Set();
  const out = [];
  for (const part of parts) {
    for (const w of String(part || '').toLowerCase().split(/[^a-z0-9]+/)) {
      if (w.length < 2 || seen.has(w)) continue;
      seen.add(w);
      out.push(w);
    }
  }
  return out.slice(0, 4);
}

function haystack(recall) {
  return [recall.title, recall.summary, ...(recall.products || []).map((p) => p && p.name), ...(recall.businesses || [])]
    .filter(Boolean).join(' ').toLowerCase();
}

/** Whether a recall is about this kind of item (any of its hint words appear). */
export function isAboutType(recall, key) {
  const t = itemType(key);
  if (!t.hints.length) return true;
  const text = haystack(recall);
  return t.hints.some((h) => text.includes(h));
}

/**
 * Splits search results into: recalls naming the brand and model, and other recalls for the
 * same brand and kind of item (worth a look, but less likely to be the same product).
 */
export function sortResults(recalls, { key, brandWords, modelWords }) {
  const exact = [];
  const related = [];
  const seen = new Set();
  for (const r of recalls || []) {
    if (!r || seen.has(r.id)) continue;
    seen.add(r.id);
    const text = haystack(r);
    const hasBrand = brandWords.every((w) => text.includes(w));
    const hasModel = modelWords.length > 0 && modelWords.every((w) => text.includes(w));
    if (hasBrand && hasModel) exact.push(r);
    else if (hasBrand && isAboutType(r, key)) related.push(r);
  }
  return { exact, related };
}
