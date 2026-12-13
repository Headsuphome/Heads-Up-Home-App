import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanCode, householdError, inviteMessage, membersLine, sharedItemsFrom, showCode } from '../src/household.js';
import { currentPlan, isPremium, planLabel } from '../src/plans.js';

const household = {
  code: 'ABC234', isOwner: false, premium: true,
  members: [
    { userId: 'u1', name: 'Connor', isOwner: true, isMe: false },
    { userId: 'u2', name: 'Sam', isOwner: false, isMe: true },
    { userId: 'u3', name: 'Alex', isOwner: false, isMe: false },
  ],
};

test('tidies and shows join codes', () => {
  assert.equal(cleanCode(' abc-234x '), 'ABC234');
  assert.equal(showCode('ABC234'), 'ABC 234');
  assert.match(inviteMessage('ABC234'), /enter this code: ABC 234/);
});

test('explains household problems in plain words', () => {
  assert.match(householdError({ code: 'code-not-found' }), /couldn't find a household/);
  assert.match(householdError(new Error('household-full')), /up to 6 people/);
  assert.match(householdError(new Error('Network request failed')), /connection/);
});

test('turns household items into read-only cupboard entries', () => {
  const rows = [
    { id: 7, user_id: 'u1', name: 'Baby monitor', brand: 'Acme', barcode: null },
    { id: 8, user_id: 'stranger', name: 'Not theirs' },
  ];
  const items = sharedItemsFrom(rows, household, { 'h-7': ['r1'] });
  assert.deepEqual(items, [{ id: 'h-7', name: 'Baby monitor', brand: 'Acme', barcode: null, dismissed: ['r1'], shared: true, addedBy: 'Connor' }]);
  assert.deepEqual(sharedItemsFrom(rows, null), []);
  assert.equal(membersLine(household), 'You, Connor and Alex');
  assert.equal(membersLine({ members: [{ name: 'Me', isMe: true }] }), 'Just you so far');
});

test('household members get Premium while the household has it', () => {
  const free = { plan: 'free', trialUsed: false, trialEndsAt: null };
  assert.equal(currentPlan({ ...free, household }), 'premium');
  assert.equal(isPremium({ ...free, household: { ...household, premium: false } }), false);
  assert.equal(isPremium({ ...free, household: { ...household, isOwner: true } }), false, 'the owner\'s Premium is their own');
  assert.equal(planLabel({ ...free, household }), 'Premium · household');
});
