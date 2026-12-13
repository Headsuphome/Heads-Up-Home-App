// Free, Premium and Trade plans. Pure rules only, so they're easy to test and change.
//
// Safety alerts are always free. Premium is about convenience and households;
// Trade is for people who look after other people's homes and products.
// Premium is a Google Play subscription ("premium", with monthly and yearly base plans),
// or the one-off free trial, which needs no payment details.

export const FREE_CUPBOARD_LIMIT = 10;
export const TRIAL_DAYS = 14;

/** The subscription's ID in Play Console, and its two base plans. */
export const PREMIUM_SKU = 'premium';
export const BASE_PLANS = ['yearly', 'monthly'];

/** Shown until Google Play's own prices load (Play's prices are the ones charged). */
export const PRICES = {
  premiumMonthly: '£1.99',
  premiumYearly: '£14.99',
  premiumYearlySaving: 'Save 37%',
  tradeMonthly: '£9.99',
};

/** What Premium adds, for the Premium page. `ready` false is shown as "Coming soon". */
export const PREMIUM_BENEFITS = [
  { icon: 'infinite', title: 'Unlimited cupboard', text: `Add everything in your home, not just ${FREE_CUPBOARD_LIMIT} items. Every one is checked against each new recall.`, ready: true },
  { icon: 'receipt', title: 'Receipt scanning', text: 'Snap a shopping receipt to add everything you bought in one go. Read on your phone, never uploaded.', ready: true },
  { icon: 'time', title: 'Recall history and refund helper', text: 'Clear steps to get your money back for each recall, a ready-written message for the shop, and a record of what you\'ve sorted.', ready: true },
  { icon: 'shield-checkmark', title: 'Second-hand checker', text: 'Check a pram, car seat, toy or charger for recalls before you buy it second-hand, with what to look out for.', ready: true },
  { icon: 'people', title: 'Household sharing', text: 'One Premium for up to 6 people. Share your cupboard so everyone hears about a recall, wherever they are.', ready: true },
  { icon: 'heart', title: 'Support an independent UK app', text: 'Your subscription keeps safety alerts free for everyone.', ready: true },
];

/** How household sharing will work, for the "Made for families" part of the Premium page. */
export const FAMILY_POINTS = [
  'Invite your family with a simple code',
  'Share one cupboard, so each item only needs adding once',
  'Everyone gets recall alerts on their own phone',
  'Each person keeps their own allergy and category choices',
  'One subscription covers up to 6 people',
];

/** `ready` false means "coming soon": shown honestly in the plan list. */
export const PLANS = [
  {
    key: 'free',
    name: 'Free',
    price: '£0',
    tagline: 'Everything you need to stay safe',
    features: [
      { text: 'Every UK recall: food, products, medicines and pets', ready: true },
      { text: 'Alerts for your categories and allergens', ready: true },
      { text: `Cupboard of up to ${FREE_CUPBOARD_LIMIT} items`, ready: true },
      { text: 'Scan barcodes to check products and fill your cupboard', ready: true },
    ],
  },
  {
    key: 'premium',
    name: 'Premium',
    price: `${PRICES.premiumMonthly} a month`,
    priceNote: `or ${PRICES.premiumYearly} a year (${PRICES.premiumYearlySaving})`,
    tagline: 'For busy households',
    features: [
      { text: 'Everything in Free', ready: true },
      { text: 'Unlimited cupboard', ready: true },
      { text: 'Receipt scanning', ready: true },
      { text: 'Household sharing for the whole family', ready: true },
      { text: 'Recall history and refund helper', ready: true },
      { text: 'Second-hand checker for prams, car seats and toys', ready: true },
    ],
  },
  {
    key: 'trade',
    name: 'Trade',
    price: `${PRICES.tradeMonthly} a month`,
    tagline: 'For electricians, landlords, nurseries and care homes',
    features: [
      { text: 'Everything in Premium', ready: true },
      { text: 'Log products by job, property or room', ready: false },
      { text: 'Alerts with the customer or property affected', ready: false },
      { text: 'Records to show inspectors and insurers', ready: false },
    ],
  },
];

/** Days left on the free trial (0 when there's no trial or it has ended). */
export function trialDaysLeft(prefs, now = new Date()) {
  if (!prefs.trialEndsAt) return 0;
  const ms = new Date(prefs.trialEndsAt).getTime() - now.getTime();
  return ms > 0 ? Math.ceil(ms / 86400000) : 0;
}

/** The plan the person can use right now. */
/** Whether this person gets Premium through a household someone else pays for. */
export function householdPremium(prefs, now = new Date()) {
  const h = prefs && prefs.household;
  if (!h || !h.premium || h.isOwner) return false;
  return !h.endsAt || !(new Date(h.endsAt) <= now); // stops once sharing has paused
}

export function currentPlan(prefs, now = new Date()) {
  if (prefs.plan === 'trade') return 'trade';
  if (prefs.plan === 'premium') return 'premium';
  if (householdPremium(prefs, now)) return 'premium';
  return trialDaysLeft(prefs, now) > 0 ? 'premium' : 'free';
}

export const isPremium = (prefs, now) => currentPlan(prefs, now) !== 'free';

/** Whether another cupboard item can be added on the current plan. */
export function canAddToCupboard(prefs, now) {
  return isPremium(prefs, now) || (prefs.cupboard || []).length < FREE_CUPBOARD_LIMIT;
}

/** The changes that start a free trial, or null if one has already been used. */
export function startTrial(prefs, now = new Date()) {
  if (prefs.trialUsed) return null;
  return {
    trialUsed: true,
    trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * 86400000).toISOString(),
  };
}

/** A short line describing the person's plan, for badges and settings. */
export function planLabel(prefs, now = new Date()) {
  const plan = currentPlan(prefs, now);
  if (plan === 'trade') return 'Trade';
  if (prefs.plan === 'premium') return 'Premium';
  if (householdPremium(prefs, now)) return 'Premium · household';
  const days = trialDaysLeft(prefs, now);
  if (days > 0) return `Premium trial · ${days} ${days === 1 ? 'day' : 'days'} left`;
  return 'Free';
}

// ---- Google Play ----------------------------------------------------------------------

function lastPhase(phases) {
  const list = Array.isArray(phases) ? phases : (phases && phases.pricingPhaseList) || [];
  return list.length ? list[list.length - 1] : null;
}

/**
 * The monthly and yearly choices in a Play subscription product, keyed by base plan:
 * { yearly: { basePlan, offerToken, price, micros, currency }, monthly: {...} }.
 * Reads both shapes the billing library has used. A plan Play doesn't offer is left out.
 */
export function premiumOptions(product) {
  const out = {};
  if (!product) return out;
  const add = (basePlan, offerId, offerToken, phase, fallbackPrice) => {
    if (!BASE_PLANS.includes(basePlan) || !offerToken) return;
    // Prefer the plain base plan over any special offer on it.
    if (out[basePlan] && (offerId || !out[basePlan].offerId)) return;
    out[basePlan] = {
      basePlan,
      offerId: offerId || null,
      offerToken,
      price: (phase && phase.formattedPrice) || fallbackPrice || null,
      micros: phase && phase.priceAmountMicros != null ? Number(phase.priceAmountMicros) : null,
      currency: (phase && phase.priceCurrencyCode) || null,
    };
  };
  for (const o of product.subscriptionOffers || []) {
    const offerId = o.id && o.id !== o.basePlanIdAndroid ? o.id : null;
    add(o.basePlanIdAndroid, offerId, o.offerTokenAndroid, lastPhase(o.pricingPhasesAndroid), o.displayPrice);
  }
  for (const d of product.subscriptionOfferDetailsAndroid || []) {
    add(d.basePlanId, d.offerId, d.offerToken, lastPhase(d.pricingPhases));
  }
  for (const key of Object.keys(out)) {
    if (!out[key].price) delete out[key];
  }
  return out;
}

/** "Save 37%" when paying yearly, worked out from Play's prices (null if unknown). */
export function yearlySaving(options) {
  const y = options && options.yearly;
  const m = options && options.monthly;
  if (!y || !m || !y.micros || !m.micros || y.currency !== m.currency) return null;
  const pct = Math.floor((1 - y.micros / (m.micros * 12)) * 100);
  return pct >= 5 ? `Save ${pct}%` : null;
}

/** What a yearly price works out at per month, e.g. "£1.25" (null if unknown). */
export function perMonth(option) {
  if (!option || !option.micros || option.currency !== 'GBP') return null;
  return `£${(Math.ceil(option.micros / 12 / 10000) / 100).toFixed(2)}`;
}

const isPremiumPurchase = (p) => p && p.productId === PREMIUM_SKU;

/** Whether Google Play says this person has Premium: { active, pending }. */
export function premiumFromPurchases(purchases) {
  const mine = (purchases || []).filter(isPremiumPurchase);
  const active = mine.some((p) => !p.purchaseState || p.purchaseState === 'purchased');
  const pending = !active && mine.some((p) => p.purchaseState === 'pending');
  return { active, pending };
}

/**
 * The changes to make after checking with Google Play. Paid Premium switches on when Play
 * has an active subscription and off when it no longer does (it ends at the close of the
 * paid period after cancelling). The free trial and Trade aren't touched.
 */
export function planChangesFromPlay(prefs, status, now = new Date()) {
  if (!status || (status.pending && !status.active)) return {};
  const checked = { premiumCheckedAt: now.toISOString() };
  if (status.active) return prefs.plan === 'premium' ? checked : { ...checked, plan: 'premium', premiumSince: now.toISOString() };
  if (prefs.plan === 'premium') return { ...checked, plan: 'free', premiumSince: null };
  return checked;
}
