import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEM_TYPES, checksFor, isAboutType, itemType, sortResults, wordsFrom } from '../src/secondhand.js';

test('builds tidy search words from what was typed', () => {
  assert.deepEqual(wordsFrom('Silver Cross', 'Pop 2'), ['silver', 'cross', 'pop']);
  assert.deepEqual(wordsFrom('iCandy', 'Peach 7 (2021)'), ['icandy', 'peach', '2021']);
  assert.deepEqual(wordsFrom('a', ''), []);
  assert.equal(wordsFrom('one two three four five').length, 4);
});

test('gives checks for each kind of item, most specific first', () => {
  assert.match(checksFor('carseat')[0], /full history/);
  assert.match(checksFor('carseat').at(-1), /repaired/);
  assert.equal(checksFor('other').length, 3);
  assert.equal(itemType('nonsense').key, 'other');
  assert.ok(ITEM_TYPES.every((t) => t.label && t.icon));
});

test('sorts recalls into the same model and others from the brand', () => {
  const recalls = [
    { id: 'a', title: 'Silver Cross recalls Pop 2 pushchair', products: [] },
    { id: 'b', title: 'Silver Cross recalls Wave pram frames', products: [] },
    { id: 'c', title: 'Silver Cross recalls bath thermometer', products: [] },
    { id: 'a', title: 'duplicate', products: [] },
    { id: 'd', title: 'Other brand Pop pushchair', products: [] },
  ];
  const { exact, related } = sortResults(recalls, { key: 'pram', brandWords: ['silver', 'cross'], modelWords: ['pop'] });
  assert.deepEqual(exact.map((r) => r.id), ['a']);
  assert.deepEqual(related.map((r) => r.id), ['b'], 'same brand and a pram, but not the thermometer');
  assert.equal(isAboutType({ title: 'Anything at all' }, 'other'), true);
  assert.equal(isAboutType({ title: 'USB charger recall', products: [{ name: 'Fast charger' }] }, 'electrical'), true);
});
