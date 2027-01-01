import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_CASE_IDS, FEATURED_CARD_IDS } from '../src/data/demo.js';
import { getCaseById } from '../src/data/cases.js';
import { TUS_PEARL_CARDS } from '../src/data/tusPearlCards.js';

test('Demo 20 tekil vaka ve şıklarda tek karşılığı olan yanıt içerir', () => {
  assert.equal(DEMO_CASE_IDS.length, 20);
  assert.equal(new Set(DEMO_CASE_IDS).size, 20);
  for (const id of DEMO_CASE_IDS) {
    const item = getCaseById(id);
    assert.equal(item?.id, id);
    const q = item.diagnosis;
    assert.equal(new Set(q.options).size, 5);
    assert.equal(q.options.filter(text => text === q.correct).length, 1);
    assert.ok(q.explanation?.trim(), id);
  }
});

test('50 kartın konuları farklı, yanıtı ve açıklaması var', () => {
  const selected = TUS_PEARL_CARDS.filter(card => FEATURED_CARD_IDS.includes(card.id));
  assert.equal(FEATURED_CARD_IDS.length, 50);
  assert.equal(selected.length, 50);
  assert.equal(new Set(selected.map(card => card.topic)).size, 50);
  assert.ok(new Set(selected.map(card => card.branchId)).size >= 12);
  for (const card of selected) {
    assert.ok(card.front && card.answer && card.explanation && card.tusTip, card.id);
  }
});
