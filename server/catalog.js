import { cases } from '../src/data/cases.js';
import { TUS_PEARL_CARDS as cards } from '../src/data/tusPearlCards.js';
import { DEMO_CASE_IDS, FEATURED_CARD_IDS } from '../src/data/demo.js';
import { MEMBER_CASE_IDS, MEMBER_CARD_IDS } from './bonus.js';

function select(items, ids) {
  const index = new Map(items.map(item => [item.id,item]));
  const subset = ids.map(id => index.get(id));
  if (subset.some(item => !item) || new Set(ids).size !== ids.length) throw Error('Çalışma setini kontrol et.');
  return subset;
}

const guest = { cases: select(cases, DEMO_CASE_IDS), cards: select(cards, FEATURED_CARD_IDS) };
const member = {
  cases: select(cases, [...DEMO_CASE_IDS, ...MEMBER_CASE_IDS]),
  cards: select(cards, [...FEATURED_CARD_IDS, ...MEMBER_CARD_IDS]),
};
const totals = { cases: cases.length, cards: cards.length, staged: cases.filter(c=>c.steps?.length).length };
const batches = [];
let batch = [], bytes = 0;
for (const item of cases) {
  const size = Buffer.byteLength(JSON.stringify(item)) + 1;
  if (bytes + size > 2100000) {
    batches.push(batch);
    batch = [];
    bytes = 0;
  }
  batch.push(item);
  bytes += size;
}
batches.push(batch);

export function getCatalog(tier, page) {
  if (tier === 'plus' && Number.isSafeInteger(page) && page >= 0 && page < batches.length)
    return { cases:batches[page], cards:page === 0 ? cards : [], pages:batches.length, totals };
  if (page !== 0 || !['guest','member'].includes(tier)) return null;
  return { ...(tier === 'guest' ? guest : member), pages:1, totals };
}
