#!/usr/bin/env node
'use strict';

// Checks that the worked entries in docs/veto-chain-entry.md are the ones examples.js
// generates, that each of them validates, and that the decision record, the supporting
// entries and the table of the chain match. Run it after any change to the document or the
// code:   node check.js [path/to/veto-chain-entry.md]

const fs = require('node:fs');
const path = require('node:path');
const E = require('./entry');
const { buildExamples, markdownBlocks, WORKED, SUPPORTING } = require('./examples');
const { validateEntry, findConflicts } = require('./validate');

const DEFAULT_DOC = path.join(__dirname, '..', '..', 'docs', 'veto-chain-entry.md');

// The block after a marker: a fenced json block, or the table that follows.
function blockAfter(text, marker) {
  const at = text.indexOf(marker);
  if (at < 0) return null;
  if (text.indexOf(marker, at + marker.length) >= 0) return { duplicate: true };
  const rest = text.slice(at + marker.length).replace(/^\s*\n/, '');
  if (rest.startsWith('```json\n')) {
    const end = rest.indexOf('\n```', 8);
    return end < 0 ? null : { json: rest.slice(8, end) };
  }
  const table = [];
  for (const line of rest.split('\n')) {
    if (!line.startsWith('|')) break;
    table.push(line);
  }
  return table.length ? { table: table.join('\n') } : null;
}

function checkDocument(file = DEFAULT_DOC) {
  const text = fs.readFileSync(file, 'utf8');
  const ex = buildExamples();
  const expected = markdownBlocks(ex);
  const store = new Map(ex.chain.map((e) => [E.entryId(e), e]));
  const ctx = { store, anchors: ex.anchors };
  const problems = [];
  const checked = [];
  const supporting = [];

  const parse = (name, marker) => {
    const block = blockAfter(text, marker);
    if (!block) { problems.push(`${name}: no block after ${marker}`); return null; }
    if (block.duplicate) { problems.push(`${name}: ${marker} appears more than once`); return null; }
    if (block.json === undefined) { problems.push(`${name}: the block after ${marker} is not a json block`); return null; }
    try { return JSON.parse(block.json); } catch (err) { problems.push(`${name}: not valid JSON (${err.message})`); return null; }
  };

  const decision = parse('decision', '<!-- worked-decision -->');
  if (decision && E.canonical(decision) !== E.canonical(ex.decision)) problems.push('decision: differs from examples.js');
  if (decision && E.hash(E.canonical(decision)) !== ex.veto.subject) problems.push('decision: its address is not the subject of the veto');

  for (const [names, prefix, list] of [[WORKED, 'worked-entry', checked], [SUPPORTING, 'supporting-entry', supporting]]) {
    for (const name of names) {
      const entry = parse(name, `<!-- ${prefix}: ${name} -->`);
      if (!entry) continue;
      list.push(name);
      if (E.canonical(entry) !== E.canonical(ex[name])) problems.push(`${name}: differs from examples.js`);
      const r = validateEntry(entry, ctx);
      if (!r.ok) problems.push(`${name}: does not validate (${r.problems.join(', ')})`);
    }
  }

  const table = blockAfter(text, '<!-- worked-chain -->');
  if (!table || table.table === undefined) problems.push('chain: no table after <!-- worked-chain -->');
  else if (table.table !== expected.chain) problems.push('chain: the table differs from examples.js');

  if (findConflicts(ex.chain).length) problems.push('chain: the worked chain holds a conflict');
  return { checked, supporting, problems };
}

if (require.main === module) {
  const file = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_DOC;
  const { checked, supporting, problems } = checkDocument(file);
  for (const p of problems) process.stdout.write(`problem: ${p}\n`);
  process.stdout.write(`${path.relative(process.cwd(), file)}: checked ${checked.concat(supporting).join(', ') || 'nothing'}, ${problems.length} problem(s)\n`);
  process.exitCode = problems.length ? 1 : 0;
}

module.exports = { checkDocument };
