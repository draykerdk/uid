'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const E = require('../entry');

const SEED = 'test';

test('canonical: sorted keys, no whitespace, integers only', () => {
  assert.equal(E.canonical({ b: 1, a: { d: [2, 'x'], c: null } }), '{"a":{"c":null,"d":[2,"x"]},"b":1}');
  assert.throws(() => E.canonical({ n: 1.5 }), /integer/);
});

test('hash: algorithm-tagged SHA-256', () => {
  assert.match(E.hash('abc'), /^sha256:[0-9a-f]{64}$/);
  assert.equal(E.hash('abc'), 'sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('keys: deterministic from a seed and a label, tagged ed25519', () => {
  const k = E.signingKey(SEED, 'a');
  assert.equal(k.id, E.signingKey(SEED, 'a').id);
  assert.match(k.id, /^ed25519:[0-9a-f]{64}$/);
  assert.notEqual(k.id, E.signingKey(SEED, 'b').id);
});

test('id: covers everything but the signatures', () => {
  const body = { v: 0, kind: 'veto', subject: E.hash('x') };
  const id = E.entryId(body);
  assert.equal(id, E.entryId(Object.assign({}, body, { signatures: [{ key: 'k', sig: 's' }] })));
  assert.notEqual(id, E.entryId(Object.assign({}, body, { subject: E.hash('y') })));
});

test('signatures: over the domain-separated id', () => {
  const k = E.signingKey(SEED, 'a');
  const id = E.entryId({ v: 0, kind: 'veto' });
  const s = E.sign(k, id);
  assert.equal(E.verify(s.key, id, s.sig), true);
  assert.equal(E.verify(s.key, E.entryId({ v: 0, kind: 'triage' }), s.sig), false);
  assert.equal(E.verify(E.signingKey(SEED, 'b').id, id, s.sig), false);
});

test('merkle root: order-independent over the commitments, empty refused', () => {
  const leaves = ['a', 'b', 'c'].map((x) => E.hash(x));
  assert.equal(E.merkleRoot(leaves), E.merkleRoot(leaves.slice().reverse()));
  assert.notEqual(E.merkleRoot(leaves), E.merkleRoot(leaves.slice(0, 2)));
  assert.throws(() => E.merkleRoot([]), /empty/);
});

test('nullifier: one per person and subject, unlinkable across subjects', () => {
  const secret = 'member-secret-1';
  const x = E.hash('decision x');
  const y = E.hash('decision y');
  assert.equal(E.nullifier(secret, x), E.nullifier(secret, x));
  assert.notEqual(E.nullifier(secret, x), E.nullifier(secret, y));
  assert.notEqual(E.nullifier(secret, x), E.nullifier('member-secret-2', x));
});

test('sealing: only the triage key opens it, and the commitment checks the opening', () => {
  const triage = E.sealingKey(SEED, 'triage');
  const field = { text: 'a weekday medical routine' };
  const sealed = E.seal(field, triage.id, { seed: SEED, label: 'f1' });
  assert.equal(sealed.sealed, true);
  assert.equal(JSON.stringify(sealed).includes('medical'), false);
  const opened = E.unseal(sealed, triage);
  assert.deepEqual(opened.value, field);
  assert.equal(E.commitmentMatches(sealed.commitment, opened.value, opened.salt), true);
  assert.equal(E.commitmentMatches(sealed.commitment, { text: 'something else' }, opened.salt), false);
  assert.throws(() => E.unseal(sealed, E.sealingKey(SEED, 'someone else')));
  const tampered = Object.assign({}, sealed, { commitment: E.hash('wrong commitment') });
  assert.throws(() => E.unseal(tampered, triage), /commitment mismatch/);
});

test('sealing: the salt is 32 bytes, keeping a 128-bit margin against a quantum search', () => {
  const triage = E.sealingKey(SEED, 'triage');
  const opened = E.unseal(E.seal({ text: 'yes' }, triage.id, { seed: SEED, label: 'f2' }), triage);
  assert.match(opened.salt, /^[0-9a-f]{64}$/);
});
