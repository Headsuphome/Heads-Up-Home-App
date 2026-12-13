import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanCode, dayLabel, householdError, householdLine, inviteMessage, membersLine, sharedItemsFrom, sharingNotice, sharingState, showCode } from '../src/household.js';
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

// Premium for the household ended on Fri 13 Dec 2030 at noon; sharing stops 7 days later.
const now = new Date('2030-12-13T12:00:00Z');
const ending = { ...household, sharing: true, premium: true, endsAt: '2030-12-20T12:00:00Z' };
const paused = { ...household, sharing: false, premium: false, endsAt: '2030-12-20T12:00:00Z' };

test('works out whether the household is sharing', () => {
  assert.equal(sharingState(null), null);
  assert.equal(sharingState(household, now), 'on', 'older servers send no sharing details');
  assert.equal(sharingState({ ...household, sharing: true, endsAt: null }, now), 'on');
  assert.equal(sharingState(ending, now), 'ending');
  assert.equal(sharingState(paused, now), 'paused');
  assert.equal(sharingState(ending, new Date('2030-12-21T00:00:00Z')), 'paused', 'pauses on time even before the next refresh');
  assert.equal(dayLabel('2030-12-20T12:00:00Z'), 'Friday 20 December');
  assert.equal(dayLabel('2030-12-20T12:00:00Z', true), 'Fri 20 Dec');
  assert.equal(dayLabel('nonsense'), '');
});

test('warns members, and offers the person who pays a way to renew', () => {
  assert.equal(sharingNotice(household, now), null);
  const member = sharingNotice(ending, now);
  assert.equal(member.title, 'Household sharing ends Friday 20 December');
  assert.match(member.text, /^Connor's Premium has ended/);
  assert.match(member.text, /keep your own cupboard and alerts/);
  assert.equal(member.renew, false);
  const owner = sharingNotice({ ...ending, isOwner: true }, now);
  assert.match(owner.text, /^Your Premium has ended/);
  assert.equal(owner.renew, true);
  const after = sharingNotice(paused, now);
  assert.equal(after.title, 'Household sharing is paused');
  assert.match(after.text, /only your own cupboard/);
  assert.notEqual(after.key, member.key, 'a new pop-up when it pauses');
  assert.equal(householdLine(household, now), 'You, Connor and Alex');
  assert.equal(householdLine(ending, now), 'Sharing ends Fri 20 Dec');
  assert.equal(householdLine(paused, now), 'Sharing paused');
});

test('once sharing pauses, only your own cupboard and no household Premium', () => {
  const rows = [{ id: 7, user_id: 'u1', name: 'Baby monitor' }];
  assert.equal(sharedItemsFrom(rows, ending, {}, now).length, 1, 'still shared in the warning week');
  assert.deepEqual(sharedItemsFrom(rows, paused, {}, now), []);
  const free = { plan: 'free', trialUsed: false, trialEndsAt: null };
  assert.equal(isPremium({ ...free, household: ending }, now), true, 'Premium carries on in the warning week');
  assert.equal(isPremium({ ...free, household: paused }, now), false);
  assert.equal(isPremium({ ...free, household: ending }, new Date('2030-12-21T00:00:00Z')), false, 'ends on time even before the next refresh');
});
