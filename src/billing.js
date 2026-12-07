// Google Play payments for Premium, using expo-iap (Google Play Billing).
//
// Play Console setup: Monetize → Products → Subscriptions → a subscription with the ID
// "premium" and two active base plans, "monthly" and "yearly". Until those exist and are
// active, Premium simply shows as "not on sale yet" and the free trial still works.
//
// Nothing here throws at import time, so the app still opens where Google Play isn't
// available (Expo Go, emulators without Play, iPhones for now).

import { Linking, Platform } from 'react-native';
import { PREMIUM_SKU, premiumFromPurchases, premiumOptions } from './plans';

const PACKAGE = 'uk.co.headsuphome.app';

let IAP = null;
try {
  IAP = Platform.OS === 'android' ? require('expo-iap') : null; // eslint-disable-line global-require
} catch (e) {
  IAP = null;
}

/** Whether this phone can buy through Google Play at all. */
export const canBuy = () => !!IAP;

let connecting = null;
function connect() {
  if (!IAP) return Promise.reject(new Error('Google Play isn\'t available on this phone.'));
  if (!connecting) {
    connecting = Promise.resolve()
      .then(() => IAP.initConnection())
      .catch((e) => { connecting = null; throw e; });
  }
  return connecting;
}

// ---- Purchases arriving from Google Play ---------------------------------------------
// Purchases can arrive at any time (for example a bank-transfer payment that clears later),
// so the listeners stay on for as long as the app is open.

const watchers = new Set();
let waiting = null; // the purchase that the Premium screen is waiting on
let listening = false;
const finished = new Set();

function tell(status) {
  watchers.forEach((w) => { try { w(status); } catch (e) { /* keep going */ } });
}

function settle(fn, value) {
  const w = waiting;
  waiting = null;
  if (w) w[fn](value);
}

async function handlePurchase(purchase) {
  if (!purchase || purchase.productId !== PREMIUM_SKU) return;
  if (purchase.purchaseState === 'pending') {
    tell({ active: false, pending: true });
    settle('resolve', { pending: true });
    return;
  }
  // Google refunds a purchase that isn't confirmed ("acknowledged") within 3 days.
  const key = purchase.purchaseToken || purchase.id || purchase.transactionId;
  if (!finished.has(key) && purchase.isAcknowledgedAndroid !== true) {
    try {
      await IAP.finishTransaction({ purchase, isConsumable: false });
      finished.add(key);
    } catch (e) { /* tried again at the next check */ }
  }
  tell({ active: true, pending: false });
  settle('resolve', { active: true });
}

function listen() {
  if (listening || !IAP) return;
  listening = true;
  IAP.purchaseUpdatedListener((purchase) => { handlePurchase(purchase).catch(() => {}); });
  IAP.purchaseErrorListener((error) => settle('reject', error));
}

/** Calls `onStatus({ active, pending })` whenever Google Play reports a Premium purchase. */
export function watchPurchases(onStatus) {
  watchers.add(onStatus);
  if (IAP) connect().then(listen).catch(() => {});
  return () => watchers.delete(onStatus);
}

// ---- What the Premium screen and app need ---------------------------------------------

/** Premium's monthly and yearly prices from Google Play, or {} if it isn't on sale yet. */
export async function loadPremium() {
  await connect();
  listen();
  const found = await IAP.fetchProducts({ skus: [PREMIUM_SKU], type: 'subs' });
  const product = (found || []).find((p) => p && (p.id === PREMIUM_SKU || p.productId === PREMIUM_SKU));
  return premiumOptions(product);
}

/** Asks Google Play whether this person has Premium: { active, pending }. Throws if Play can't be reached. */
export async function checkPremium() {
  await connect();
  listen();
  const purchases = (await IAP.getAvailablePurchases()) || [];
  // Confirm any purchase that wasn't confirmed last time (the app may have closed mid-way).
  await Promise.all(purchases
    .filter((p) => p && p.productId === PREMIUM_SKU && p.purchaseState !== 'pending' && p.isAcknowledgedAndroid === false)
    .map((p) => IAP.finishTransaction({ purchase: p, isConsumable: false }).catch(() => {})));
  return premiumFromPurchases(purchases);
}

/**
 * Opens Google Play's payment sheet for a monthly or yearly option from loadPremium().
 * Resolves { active: true } once paid, { pending: true } if payment is still clearing,
 * or { cancelled: true } if the person backed out. Throws on other problems.
 */
export async function buyPremium(option) {
  await connect();
  listen();
  if (waiting) settle('resolve', { cancelled: true });
  const result = new Promise((resolve, reject) => { waiting = { resolve, reject }; });
  try {
    const bought = await IAP.requestPurchase({
      request: {
        google: {
          skus: [PREMIUM_SKU],
          subscriptionOffers: [{ sku: PREMIUM_SKU, offerToken: option.offerToken }],
        },
      },
      type: 'subs',
    });
    // Some versions also hand the purchase straight back as well as to the listener.
    const list = Array.isArray(bought) ? bought : bought ? [bought] : [];
    for (const p of list) await handlePurchase(p);
  } catch (e) {
    settle('reject', e);
  }
  try {
    return await result;
  } catch (e) {
    if (isCancelled(e)) return { cancelled: true };
    if (isAlreadyOwned(e)) return checkPremium();
    throw e;
  }
}

function codeOf(e) {
  return String((e && (e.code || e.responseCode)) || '').toLowerCase();
}

export const isCancelled = (e) => /cancel/.test(codeOf(e)) || /cancel/i.test(String(e && e.message));
const isAlreadyOwned = (e) => /already-owned|already_owned|alreadyowned/.test(codeOf(e));

/** Opens Google Play's page for managing or cancelling Premium. */
export async function manageSubscription() {
  try {
    await connect();
    await IAP.deepLinkToSubscriptions({ skuAndroid: PREMIUM_SKU, packageNameAndroid: PACKAGE });
  } catch (e) {
    await Linking.openURL(`https://play.google.com/store/account/subscriptions?sku=${PREMIUM_SKU}&package=${PACKAGE}`);
  }
}
