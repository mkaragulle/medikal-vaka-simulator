import { test } from 'node:test';
import assert from 'node:assert/strict';
import { membershipFor } from '../server/access.js';
import { getCatalog } from '../server/catalog.js';
import handler from '../api/study-access.js';

test('Google accounts require verified email, Plus requires a future expiration', () => {
  const account = { sub:'example', email:'test@example.org', email_verified:true, firebase:{sign_in_provider:'google.com'} };
  assert.equal(membershipFor({ ...account, email_verified:false }), null);
  assert.equal(membershipFor({ ...account, firebase:{sign_in_provider:'password'} }), null);
  assert.equal(membershipFor({ ...account, tier:'plus' }).tier, 'member');
  assert.equal(membershipFor({ ...account, plusUntil:100 }, 100).tier, 'member');
  assert.equal(membershipFor({ ...account, plusUntil:101 }, 100).tier, 'plus');
});

test('Member content includes the entire guest set and a second distinct set', () => {
  const guest = getCatalog('guest',0);
  const member = getCatalog('member',0);
  for (const [key, size] of [['cases',20],['cards',50]]) {
    assert.equal(guest[key].length,size);
    assert.deepEqual(member[key].slice(0,size),guest[key]);
    assert.equal(new Set(member[key].map(item => item.id)).size,2*size);
    assert.equal(member[key].length,2*size);
  }
  assert.equal(new Set(member.cards.map(item => item.topic)).size,100);
  assert.equal(getCatalog('guest',1),null);
  assert.equal(getCatalog('member',1),null);
});

test('Paginated Plus content stays within the response limit and covers the catalog', () => {
  const first = getCatalog('plus',0);
  const cases = new Set();
  for (let i=0; i<first.pages; i++) {
    const page = getCatalog('plus',i);
    assert.ok(Buffer.byteLength(JSON.stringify(page)) < 4400000);
    for (const item of page.cases) cases.add(item.id);
  }
  assert.equal(first.cards.length,first.totals.cards);
  assert.equal(cases.size,first.totals.cases);
  assert.equal(getCatalog('plus',first.pages),null);
});

test('Query strings cannot grant access to member content', async () => {
  const res = {
    status(code) { this.code = code; return this; },
    setHeader(key,value) { this[key] = value; },
    json(data) { this.data = data; },
    end() {},
  };
  const req = {method:'GET', headers:{}, query:{tier:'plus', uid:'example'}};
  await handler(req,res);
  assert.equal(res.code,200);
  assert.equal(res.data.tier,'guest');
  assert.equal(res.data.cases.length,20);
  assert.match(res['Cache-Control'],/no-store/);
  await handler({...req,headers:{authorization:'Bearer invalid'}},res);
  assert.equal(res.code,401);
});
