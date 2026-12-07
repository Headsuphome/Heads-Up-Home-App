import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FREE_CUPBOARD_LIMIT, canAddToCupboard, currentPlan, isPremium, planLabel, startTrial, trialDaysLeft } from '../src/plans.js';

const now = new Date('2026-10-15T12:00:00Z');
const items = (n) => Array.from({ length: n }, (_, i) => ({ id: String(i) }));
const free = { plan: 'free', trialUsed: false, trialEndsAt: null, cupboard: [] };

test('free plan allows a limited cupboard', () => {
  assert.equal(currentPlan(free, now), 'free');
  assert.equal(canAddToCupboard({ ...free, cupboard: items(FREE_CUPBOARD_LIMIT - 1) }, now), true);
  assert.equal(canAddToCupboard({ ...free, cupboard: items(FREE_CUPBOARD_LIMIT) }, now), false);
  assert.equal(planLabel(free, now), 'Free');
});

test('a 14-day trial gives Premium once, then ends', () => {
  const changes = startTrial(free, now);
  const trial = { ...free, ...changes, cupboard: items(25) };
  assert.equal(trialDaysLeft(trial, now), 14);
  assert.equal(isPremium(trial, now), true);
  assert.equal(canAddToCupboard(trial, now), true);
  assert.equal(planLabel(trial, now), 'Premium trial · 14 days left');
  assert.equal(startTrial(trial, now), null, 'a trial can only be used once');

  const after = new Date('2026-10-30T12:00:01Z');
  assert.equal(trialDaysLeft(trial, after), 0);
  assert.equal(currentPlan(trial, after), 'free');
  assert.equal(canAddToCupboard(trial, after), false, 'items stay, but no more can be added');
  assert.equal(planLabel({ ...trial, trialEndsAt: '2026-10-16T11:00:00Z' }, now), 'Premium trial · 1 day left');
});

test('paid plans', () => {
  assert.equal(currentPlan({ ...free, plan: 'premium' }, now), 'premium');
  assert.equal(planLabel({ ...free, plan: 'premium' }, now), 'Premium');
  assert.equal(currentPlan({ ...free, plan: 'trade' }, now), 'trade');
  assert.equal(isPremium({ ...free, plan: 'trade', cupboard: items(99) }, now), true);
});

// ---- Google Play ----
import { PREMIUM_SKU, perMonth, planChangesFromPlay, premiumFromPurchases, premiumOptions, yearlySaving } from '../src/plans.js';

const phase = (price, micros) => ({ formattedPrice: price, priceAmountMicros: String(micros), priceCurrencyCode: 'GBP', billingPeriod: 'P1M', recurrenceMode: 1 });

test('reads monthly and yearly prices from either product shape', () => {
  const newer = {
    id: PREMIUM_SKU,
    subscriptionOffers: [
      { id: 'yearly', basePlanIdAndroid: 'yearly', offerTokenAndroid: 'tok-y', displayPrice: '£14.99', pricingPhasesAndroid: { pricingPhaseList: [phase('£14.99', 14990000)] } },
      { id: 'monthly', basePlanIdAndroid: 'monthly', offerTokenAndroid: 'tok-m', displayPrice: '£1.99', pricingPhasesAndroid: { pricingPhaseList: [phase('£1.99', 1990000)] } },
      { id: 'other', basePlanIdAndroid: 'weekly', offerTokenAndroid: 'tok-w', displayPrice: '£0.99' },
    ],
  };
  const a = premiumOptions(newer);
  assert.deepEqual(Object.keys(a).sort(), ['monthly', 'yearly']);
  assert.equal(a.yearly.offerToken, 'tok-y');
  assert.equal(a.monthly.price, '£1.99');
  assert.equal(yearlySaving(a), 'Save 37%');
  assert.equal(perMonth(a.yearly), '£1.25');

  const older = {
    subscriptionOfferDetailsAndroid: [
      { basePlanId: 'monthly', offerId: 'intro', offerToken: 'tok-intro', pricingPhases: { pricingPhaseList: [phase('Free', 0), phase('£1.99', 1990000)] } },
      { basePlanId: 'monthly', offerId: null, offerToken: 'tok-m', pricingPhases: { pricingPhaseList: [phase('£1.99', 1990000)] } },
    ],
  };
  const b = premiumOptions(older);
  assert.equal(b.monthly.offerToken, 'tok-m', 'the plain base plan wins over a special offer');
  assert.equal(b.monthly.price, '£1.99');
  assert.equal(b.yearly, undefined);
  assert.equal(yearlySaving(b), null);
  assert.deepEqual(premiumOptions(null), {});
});

test('works out Premium from Google Play purchases', () => {
  assert.deepEqual(premiumFromPurchases([]), { active: false, pending: false });
  assert.deepEqual(premiumFromPurchases([{ productId: PREMIUM_SKU, purchaseState: 'purchased' }]), { active: true, pending: false });
  assert.deepEqual(premiumFromPurchases([{ productId: PREMIUM_SKU, purchaseState: 'pending' }]), { active: false, pending: true });
  assert.deepEqual(premiumFromPurchases([{ productId: 'something-else', purchaseState: 'purchased' }]), { active: false, pending: false });
});

test('turns paid Premium on and off to match Google Play', () => {
  const on = planChangesFromPlay(free, { active: true }, now);
  assert.equal(on.plan, 'premium');
  const paid = { ...free, ...on };
  assert.equal(planChangesFromPlay(paid, { active: true }, now).plan, undefined, 'no change while it stays active');
  assert.equal(planChangesFromPlay(paid, { active: false }, now).plan, 'free', 'ends when Play says it has ended');
  const trial = { ...free, ...startTrial(free, now) };
  assert.equal(planChangesFromPlay(trial, { active: false }, now).plan, undefined, 'the free trial carries on');
  assert.equal(currentPlan(trial, now), 'premium');
  assert.equal(planChangesFromPlay({ ...free, plan: 'trade' }, { active: false }, now).plan, undefined, 'Trade is left alone');
  assert.deepEqual(planChangesFromPlay(free, null, now), {}, 'no answer from Play changes nothing');
  assert.deepEqual(planChangesFromPlay(paid, { active: false, pending: true }, now), {}, 'a payment still clearing changes nothing');
});
