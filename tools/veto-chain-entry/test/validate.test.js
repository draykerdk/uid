'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const E = require('../entry');
const { buildExamples } = require('../examples');
const { validateEntry, findConflicts } = require('../validate');

const ex = buildExamples();
const store = new Map(ex.chain.map((e) => [E.entryId(e), e]));
const ctx = { store, anchors: ex.anchors };

test('examples: the three worked entries validate against what precedes them', () => {
  for (const name of ['veto', 'triage', 'conclusion']) {
    assert.deepEqual(validateEntry(ex[name], ctx), { ok: true, problems: [] }, name);
  }
});

test('examples: they form a sequence that answers one another', () => {
  assert.deepEqual(ex.triage.refs, [E.entryId(ex.veto)]);
  assert.ok(ex.conclusion.refs.includes(E.entryId(ex.triage)));
  assert.ok(ex.conclusion.refs.includes(E.entryId(ex.veto)));
  assert.equal(ex.triage.subject, ex.veto.subject);
  assert.equal(ex.conclusion.subject, ex.veto.subject);
  assert.ok(ex.triage.prev.includes(E.entryId(ex.veto)));
});

test('examples: generation is deterministic', () => {
  assert.equal(JSON.stringify(buildExamples()), JSON.stringify(ex));
});

test('validate: a changed ground breaks the id and the signature', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  v.grounds.intention.value = 'something the author did not sign';
  const r = validateEntry(v, ctx);
  assert.equal(r.ok, false);
  assert.ok(r.problems.includes('signature'));
});

test('validate: a standing statement against an unknown roster root is refused', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  v.standing[0].statement.root = E.hash('a roster nobody published');
  const resigned = E.signEntry(v, [ex.keys.vetoAuthor]);
  assert.ok(validateEntry(resigned, ctx).problems.includes('standing-root'));
});

test('validate: the standing statement must bind the key that signed', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  const other = E.signingKey('elsewhere', 'k');
  const resigned = E.signEntry(v, [other]);
  assert.ok(validateEntry(resigned, ctx).problems.includes('standing-binding'));
});

test('validate: a previous entry that is not held yet makes the entry wait, not fail', () => {
  const v = JSON.parse(JSON.stringify(ex.triage));
  const r = validateEntry(v, { store: new Map([[E.entryId(ex.chain[0]), ex.chain[0]]]), anchors: ex.anchors });
  assert.equal(r.ok, false);
  assert.deepEqual(r.problems, ['missing-prev']);
  assert.equal(r.wait, true);
});

test('validate: prev must be sorted, unique and non-empty', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  v.prev = [];
  assert.ok(validateEntry(E.signEntry(v, [ex.keys.vetoAuthor]), ctx).problems.includes('prev-shape'));
});

test('validate: a triage outcome must be signed by a triage key of its context', () => {
  const t = JSON.parse(JSON.stringify(ex.triage));
  const resigned = E.signEntry(t, [E.signingKey('elsewhere', 'impostor')]);
  assert.ok(validateEntry(resigned, ctx).problems.includes('triage-signer'));
});

test('validate: a council conclusion needs as many distinct council signers as the convocation asks', () => {
  const c = JSON.parse(JSON.stringify(ex.conclusion));
  const one = E.signEntry(c, [ex.keys.council[0]]);
  assert.ok(validateEntry(one, ctx).problems.includes('signers'));
});

test('validate: the supporting entries validate too', () => {
  for (const name of ['roster', 'otherVeto', 'convocation']) {
    assert.deepEqual(validateEntry(ex[name], ctx), { ok: true, problems: [] }, name);
  }
});

test('validate: a roster is published only by a roster key of its context', () => {
  const r = JSON.parse(JSON.stringify(ex.roster));
  const resigned = E.signEntry(r, [E.signingKey('elsewhere', 'impostor')]);
  assert.deepEqual(validateEntry(resigned, ctx).problems, ['roster-signer']);
});

test('validate: a standing root must come from a roster the veto descends from', () => {
  const r = E.signEntry({ ...JSON.parse(JSON.stringify(ex.roster)), epoch: 8, signed_at: '2026-12-10T00:00:00Z' }, [ex.keys.rosterPublisher]);
  const v = JSON.parse(JSON.stringify(ex.veto));
  v.standing[0].statement.epoch = 8;
  const resigned = E.signEntry(v, [ex.keys.vetoAuthor]);
  const withLater = { store: new Map([...store, [E.entryId(r), r]]), anchors: ex.anchors };
  assert.deepEqual(validateEntry(resigned, withLater).problems, ['standing-root']);
});

test('validate: a council is convened only by a composer key of its context', () => {
  const c = JSON.parse(JSON.stringify(ex.convocation));
  const resigned = E.signEntry(c, [E.signingKey('elsewhere', 'impostor')]);
  assert.deepEqual(validateEntry(resigned, ctx).problems, ['composer-signer']);
});

test('validate: a convocation cannot ask for more signers than the council has', () => {
  const c = JSON.parse(JSON.stringify(ex.convocation));
  c.council.min_signers = 6;
  assert.deepEqual(validateEntry(E.signEntry(c, [ex.keys.councilComposer]), ctx).problems, ['council']);
});

test('conflicts: same nullifier, different content, neither supersedes, is equivocation', () => {
  const twin = JSON.parse(JSON.stringify(ex.veto));
  twin.grounds.intention.value = 'a second account of the same veto';
  const signedTwin = E.signEntry(twin, [ex.keys.vetoAuthor]);
  const found = findConflicts([ex.veto, signedTwin]);
  assert.equal(found.length, 1);
  assert.equal(found[0].type, 'equivocation');
});

test('conflicts: a revision that supersedes the earlier veto is not equivocation', () => {
  const rev = JSON.parse(JSON.stringify(ex.veto));
  rev.grounds.intention.value = 'the same veto, stated more precisely';
  rev.supersedes = E.entryId(ex.veto);
  rev.prev = [E.entryId(ex.veto)];
  const signedRev = E.signEntry(rev, [ex.keys.vetoAuthor]);
  assert.deepEqual(findConflicts([ex.veto, signedRev]), []);
});

test('conflicts: two vetoes on the same previous entries by different people are concurrency, not conflict', () => {
  assert.deepEqual(findConflicts([ex.veto, ex.otherVeto]), []);
});

test('conflicts: two different answers of the same kind to the same entry, neither superseding, diverge', () => {
  const t = JSON.parse(JSON.stringify(ex.triage));
  t.outcome = 'not-passed';
  const second = E.signEntry(t, [ex.keys.triage]);
  const found = findConflicts([ex.veto, ex.triage, second]);
  assert.deepEqual(found.map((c) => c.type), ['divergent-answer']);
  const t2 = JSON.parse(JSON.stringify(second));
  t2.supersedes = E.entryId(ex.triage);
  t2.prev = [E.entryId(ex.triage)];
  assert.deepEqual(findConflicts([ex.veto, ex.triage, E.signEntry(t2, [ex.keys.triage])]), []);
});

test('validate: the scope stays public, because the executor has to know what it holds', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  v.grounds.scope = E.seal(v.grounds.scope.value, ex.keys.triageSealing.id, { seed: 'test', label: 'scope' });
  const r = validateEntry(E.signEntry(v, [ex.keys.vetoAuthor]), ctx);
  assert.deepEqual(r.problems, ['scope-sealed']);
});

test('validate: a sealed field addressed to a key that is not a triage key is refused', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  v.grounds.facts[2] = E.seal({ text: 'x' }, E.sealingKey('test', 'outsider').id, { seed: 'test', label: 'fact' });
  const r = validateEntry(E.signEntry(v, [ex.keys.vetoAuthor]), ctx);
  assert.deepEqual(r.problems, ['sealed-recipient']);
});

test('validate: a triage that does not record reading every sealed field is refused', () => {
  const t = JSON.parse(JSON.stringify(ex.triage));
  t.read = [];
  const r = validateEntry(E.signEntry(t, [ex.keys.triage]), ctx);
  assert.deepEqual(r.problems, ['sealed-unread']);
});

test('validate: an entry may answer only entries its signer had seen (ancestors through prev)', () => {
  const t = JSON.parse(JSON.stringify(ex.triage));
  t.prev = [E.entryId(ex.otherVeto)];
  const r = validateEntry(E.signEntry(t, [ex.keys.triage]), ctx);
  assert.ok(r.problems.includes('refs-not-ancestor'), r.problems.join());
});

test('validate: a veto can supersede only a veto under the same nullifier', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  v.supersedes = E.entryId(ex.otherVeto);
  v.prev = [E.entryId(ex.veto), E.entryId(ex.otherVeto)].sort();
  const r = validateEntry(E.signEntry(v, [ex.keys.vetoAuthor]), ctx);
  assert.deepEqual(r.problems, ['supersedes']);
});

test('validate: an unknown kind or version is refused without further checks', () => {
  assert.deepEqual(validateEntry({ ...ex.veto, kind: 'vote' }, ctx).problems, ['kind']);
  assert.deepEqual(validateEntry({ ...ex.veto, v: 1 }, ctx).problems, ['kind']);
});

test('validate: a veto is signed only by the one-time key its statement binds', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  const longTerm = E.signingKey('test', 'a long-term key that would identify the member');
  const both = E.signEntry(v, [ex.keys.vetoAuthor, longTerm]);
  assert.deepEqual(validateEntry(both, ctx).problems, ['unbound-signer']);
});

test('validate: every signature on a conclusion belongs to a council statement', () => {
  const c = JSON.parse(JSON.stringify(ex.conclusion));
  const extra = E.signEntry(c, ex.keys.council.concat([E.signingKey('test', 'outsider')]));
  assert.deepEqual(validateEntry(extra, ctx).problems, ['unbound-signer']);
});

test('validate: a triage outcome is one of the outcomes the specification lists', () => {
  const t = JSON.parse(JSON.stringify(ex.triage));
  t.outcome = 'approved';
  assert.deepEqual(validateEntry(E.signEntry(t, [ex.keys.triage]), ctx).problems, ['outcome']);
});

test('validate: a panel order names one of the adjustments, or none', () => {
  const c = JSON.parse(JSON.stringify(ex.conclusion));
  c.order.adjustment = 'cancel-the-decision-quietly';
  assert.deepEqual(validateEntry(E.signEntry(c, ex.keys.council), ctx).problems, ['order']);
  c.order.adjustment = 'none';
  assert.deepEqual(validateEntry(E.signEntry(c, ex.keys.council), ctx).problems, []);
});

test('validate: empty grounds strings are refused', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  v.grounds.intention = { value: '   ' };
  const r = validateEntry(E.signEntry(v, [ex.keys.vetoAuthor]), ctx);
  assert.equal(r.ok, false);
  assert.ok(r.problems.includes('grounds'));
});

test('validate: malformed standing on supersedes is refused without crashing', () => {
  const v = JSON.parse(JSON.stringify(ex.veto));
  v.supersedes = E.entryId(ex.veto);
  v.prev = [E.entryId(ex.veto)];
  v.standing = [];
  const r = validateEntry(E.signEntry(v, [ex.keys.vetoAuthor]), ctx);
  assert.equal(r.ok, false);
  assert.ok(r.problems.includes('supersedes'));
  assert.ok(r.problems.includes('standing'));
});

test('conflicts: transitive revision chain (A <- B <- C) is not equivocation', () => {
  const rev1 = JSON.parse(JSON.stringify(ex.veto));
  rev1.grounds.intention.value = 'first revision';
  rev1.supersedes = E.entryId(ex.veto);
  rev1.prev = [E.entryId(ex.veto)];
  const signed1 = E.signEntry(rev1, [ex.keys.vetoAuthor]);

  const rev2 = JSON.parse(JSON.stringify(ex.veto));
  rev2.grounds.intention.value = 'second revision';
  rev2.supersedes = E.entryId(signed1);
  rev2.prev = [E.entryId(signed1)];
  const signed2 = E.signEntry(rev2, [ex.keys.vetoAuthor]);

  assert.deepEqual(findConflicts([ex.veto, signed1, signed2]), []);
});

test('validate: a conclusion cannot hijack a veto using a convocation for another decision', () => {
  const otherTriage = JSON.parse(JSON.stringify(ex.triage));
  otherTriage.subject = ex.otherVeto.subject;
  otherTriage.refs = [E.entryId(ex.otherVeto)];
  otherTriage.prev = [E.entryId(ex.otherVeto)];
  otherTriage.read = [];
  const signedOtherTriage = E.signEntry(otherTriage, [ex.keys.triage]);

  const otherConv = JSON.parse(JSON.stringify(ex.convocation));
  otherConv.subject = ex.otherVeto.subject;
  otherConv.refs = [E.entryId(signedOtherTriage)];
  otherConv.prev = [E.entryId(signedOtherTriage)];
  const signedOtherConv = E.signEntry(otherConv, [ex.keys.councilComposer]);

  const hijack = JSON.parse(JSON.stringify(ex.conclusion));
  hijack.refs = [E.entryId(ex.veto), E.entryId(ex.triage), E.entryId(signedOtherConv)].sort();
  hijack.prev = [E.entryId(ex.triage), E.entryId(signedOtherConv)].sort();
  const signedHijack = E.signEntry(hijack, ex.keys.council);

  const extended = new Map([...store, [E.entryId(signedOtherTriage), signedOtherTriage], [E.entryId(signedOtherConv), signedOtherConv]]);
  const r = validateEntry(signedHijack, { store: extended, anchors: ex.anchors });
  assert.equal(r.ok, false);
  assert.ok(r.problems.includes('refs-kind'));
  assert.ok(r.problems.includes('subject'));
});

test('validate: a member with standing can convene a council directly on a veto without composer monopoly', () => {
  const convKey = E.signingKey('test', 'member-convener');
  const directConv = E.signEntry({
    v: 0,
    kind: 'convocation',
    context: ex.veto.context,
    subject: ex.veto.subject,
    refs: [E.entryId(ex.veto)],
    prev: [E.entryId(ex.veto)],
    council: ex.convocation.council,
    standing: [{
      statement: {
        context: ex.veto.context,
        epoch: 7,
        root: ex.roster.root,
        subject: ex.veto.subject,
        nullifier: E.nullifier('convener-secret', ex.veto.subject),
        binds: convKey.id,
      },
      proof: { system: 'unspecified', value: 'PLACEHOLDER' },
    }],
    signed_at: '2026-12-05T12:30:00Z',
  }, [convKey]);
  assert.deepEqual(validateEntry(directConv, ctx), { ok: true, problems: [] });
});

test('validate: an execution entry records operational action on a decision for unaware vs ignored detection', () => {
  const execKey = E.signingKey('test', 'executor-node');
  const execAnchors = {
    [ex.veto.context]: Object.assign({}, ex.anchors[ex.veto.context], { executor: [execKey.id] }),
  };
  const execEntry = E.signEntry({
    v: 0,
    kind: 'execution',
    context: ex.veto.context,
    subject: ex.veto.subject,
    prev: [E.entryId(ex.roster)],
    execution: { action: 'Applied Saturday closure schedule', status: 'executed' },
    signed_at: '2026-12-04T08:00:00Z',
  }, [execKey]);
  assert.deepEqual(validateEntry(execEntry, { store, anchors: execAnchors }), { ok: true, problems: [] });
});
