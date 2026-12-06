'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { checkDocument } = require('../check');

test('check: the worked entries in the published specification match the generator', () => {
  const r = checkDocument(path.join(__dirname, '..', '..', '..', 'docs', 'veto-chain-entry.md'));
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.checked, ['veto', 'triage', 'conclusion']);
});
