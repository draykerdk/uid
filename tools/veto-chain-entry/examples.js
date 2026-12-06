#!/usr/bin/env node
'use strict';

// Generates the worked entries of docs/veto-chain-entry.md: a veto, the triage outcome
// that answers it and the conclusion (order) of the member council that examined it, with
// the entries they rest on. Deterministic: run it again and the bytes are the same.
//
//   node examples.js            prints the chain, one entry per block
//   node examples.js --json     prints everything as JSON
//   node examples.js --markdown prints the blocks as docs/veto-chain-entry.md shows them

const E = require('./entry');

const SEED = 'uid#5 worked entries';
const CONTEXT = 'ctx:workshop-commons';
const PROOF_PLACEHOLDER = {
  system: 'unspecified',
  value: 'PLACEHOLDER: no zero-knowledge proof system has been chosen yet (open question 1)',
};

function standing(statement) {
  return { statement, proof: PROOF_PLACEHOLDER };
}

function buildExamples() {
  const decision = {
    context: CONTEXT,
    by: 'fn:workshop-scheduling',
    decision: 'Close the shared workshop on Saturdays from 2027-01-09, to concentrate maintenance on that day.',
    published: '2026-12-01',
  };
  const otherDecision = {
    context: CONTEXT,
    by: 'fn:archive-hosting',
    decision: 'Move the shared archive of workshop plans to a new host.',
    published: '2026-12-02',
  };
  const subject = E.hash(E.canonical(decision));
  const otherSubject = E.hash(E.canonical(otherDecision));

  const memberSecrets = Array.from({ length: 12 }, (_, i) => `${SEED}/member-secret/${i + 1}`);
  const councilSecrets = Array.from({ length: 5 }, (_, i) => `${SEED}/council-secret/${i + 1}`);
  const keys = {
    rosterPublisher: E.signingKey(SEED, 'roster publisher'),
    councilComposer: E.signingKey(SEED, 'council composer'),
    triage: E.signingKey(SEED, 'triage: workshop commons'),
    triageSealing: E.sealingKey(SEED, 'triage: workshop commons'),
    vetoAuthor: E.signingKey(SEED, 'veto: one-time key'),
    otherVetoAuthor: E.signingKey(SEED, 'other veto: one-time key'),
    council: [1, 2, 3].map((n) => E.signingKey(SEED, `council member ${n}: one-time key`)),
  };
  const membersRoot = E.merkleRoot(memberSecrets.map(E.identityCommitment));
  const councilRoot = E.merkleRoot(councilSecrets.map(E.identityCommitment));

  const roster = E.signEntry({
    v: 0,
    kind: 'roster',
    context: CONTEXT,
    epoch: 7,
    root: membersRoot,
    size: memberSecrets.length,
    prev: [],
    signed_at: '2026-12-01T00:00:00Z',
  }, [keys.rosterPublisher]);
  const rosterId = E.entryId(roster);

  const sealedFact = E.seal(
    { text: 'I have a weekday medical treatment that keeps me from coming on weekdays until at least June 2027.' },
    keys.triageSealing.id,
    { seed: SEED, label: 'veto: fact 3' },
  );

  const veto = E.signEntry({
    v: 0,
    kind: 'veto',
    veto: 'contextual',
    context: CONTEXT,
    subject,
    prev: [rosterId],
    grounds: {
      intention: { value: 'Keep the workshop usable for the members who can only come on Saturdays.' },
      motives: { value: 'For some of us Saturday is the only day the workshop can be reached. Closing it on Saturdays removes our access to the tools altogether, not on one day of the week.' },
      scope: {
        value: {
          action: 'Closing the shared workshop on Saturdays from 2027-01-09.',
          affected: 'Members of the workshop commons who work on weekdays during the opening hours.',
          cost_of_interrupting: 'The maintenance shift planned for Saturdays would need another slot, and the volunteers who planned it would have to change their week.',
        },
      },
      facts: [
        { value: 'Weekday opening hours are 09:00 to 17:00 (published schedule of the workshop commons).' },
        { value: 'In the last twelve weeks, 148 of 477 recorded sessions took place on Saturdays (attendance record of the workshop commons).' },
        sealedFact,
      ],
    },
    standing: [standing({
      context: CONTEXT,
      epoch: 7,
      root: membersRoot,
      subject,
      nullifier: E.nullifier(memberSecrets[3], subject),
      binds: keys.vetoAuthor.id,
    })],
    signed_at: '2026-12-03T18:40:00Z',
  }, [keys.vetoAuthor]);
  const vetoId = E.entryId(veto);

  const otherVeto = E.signEntry({
    v: 0,
    kind: 'veto',
    veto: 'contextual',
    context: CONTEXT,
    subject: otherSubject,
    prev: [rosterId],
    grounds: {
      intention: { value: 'Keep the archive of plans readable offline at the workshop.' },
      motives: { value: 'The new host is only reachable online, and the workshop has no reliable connection.' },
      scope: { value: { action: 'Moving the archive of workshop plans to a new host.', affected: 'Members who consult the plans at the workshop.', cost_of_interrupting: 'The current host stays in use longer.' } },
      facts: [{ value: 'The workshop connection failed on 9 of the last 30 days (connection log of the workshop commons).' }],
    },
    standing: [standing({
      context: CONTEXT,
      epoch: 7,
      root: membersRoot,
      subject: otherSubject,
      nullifier: E.nullifier(memberSecrets[8], otherSubject),
      binds: keys.otherVetoAuthor.id,
    })],
    signed_at: '2026-12-03T19:05:00Z',
  }, [keys.otherVetoAuthor]);
  const otherVetoId = E.entryId(otherVeto);

  const triage = E.signEntry({
    v: 0,
    kind: 'triage',
    context: CONTEXT,
    subject,
    refs: [vetoId],
    prev: [vetoId, otherVetoId].sort(),
    outcome: 'escalate',
    reasons: {
      verification: 'Opening hours confirmed against the published schedule. The Saturday share confirmed against the attendance record: 148 of 477 sessions. The sealed fact was read. It is consistent with the stated motive, and triage did not check it against medical records, which it does not open.',
      interpretation: 'The grounds bring information the decision did not consider: it counted Saturday sessions as movable, and for some members they are not. This is within the scope the veto claims.',
      detection: 'No other veto on this decision repeats these grounds, and the record shows no sign of coordinated or fabricated grounds.',
      proportion: 'A bounded test that keeps part of Saturday open is preferable to withdrawing the decision. Any adjustment moves the maintenance shift, which is a commitment of the maintenance volunteers.',
      recourse: 'An adjustment trades the access of one group against the commitments of another. Triage does not settle trade-offs between groups, so a member council is convened.',
    },
    read: [sealedFact.commitment],
    effect: { state: 'held', scope: 'The Saturday closure does not take effect while the council examines it.' },
    signed_at: '2026-12-05T10:00:00Z',
  }, [keys.triage]);
  const triageId = E.entryId(triage);

  const convocation = E.signEntry({
    v: 0,
    kind: 'convocation',
    context: CONTEXT,
    subject,
    refs: [triageId],
    prev: [triageId],
    council: {
      root: councilRoot,
      size: councilSecrets.length,
      min_signers: 3,
      composition: 'Members most affected by the decision and members best informed about it (maintenance volunteers, keepers of the attendance record), composed by Dknowledge from recorded criteria. No member drawn by lot.',
    },
    signed_at: '2026-12-05T12:00:00Z',
  }, [keys.councilComposer]);
  const convocationId = E.entryId(convocation);

  const conclusion = E.signEntry({
    v: 0,
    kind: 'conclusion',
    context: CONTEXT,
    subject,
    refs: [vetoId, triageId, convocationId].sort(),
    prev: [convocationId],
    order: {
      adjustment: 'narrower-scope',
      text: 'Keep the workshop open on Saturdays from 08:00 to 13:00 for eight weeks from 2027-01-09, as a bounded test. The maintenance shift moves to Saturday afternoon. Review on 2027-03-06 with the attendance and maintenance records.',
      binds: { decision: subject, scope: 'Saturdays 08:00 to 13:00', until: '2027-03-06' },
    },
    reasons: "The veto's grounds were verified and showed a dependency the decision had not counted. The maintenance volunteers on the council confirmed that the afternoon covers the work. The narrower scope keeps both the purpose of the decision, concentrated maintenance, and the access the veto defends.",
    standing: keys.council.map((k, i) => standing({
      root: councilRoot,
      subject: convocationId,
      nullifier: E.nullifier(councilSecrets[i], convocationId),
      binds: k.id,
    })),
    signed_at: '2026-12-06T16:30:00Z',
  }, keys.council);

  return {
    decision,
    otherDecision,
    chain: [roster, veto, otherVeto, triage, convocation, conclusion],
    roster,
    veto,
    otherVeto,
    triage,
    convocation,
    conclusion,
    // What a node is configured with for this context: which keys may publish a roster,
    // read and answer sealed grounds as triage, and convene a council. How a node learns
    // them is open question 3; here they are given.
    anchors: {
      [CONTEXT]: {
        roster: [keys.rosterPublisher.id],
        triage: { signing: [keys.triage.id], sealing: [keys.triageSealing.id] },
        composer: [keys.councilComposer.id],
      },
    },
    keys,
  };
}

// The blocks of docs/veto-chain-entry.md that come from this file, as they appear there.
// check.js compares the document with them.
const WORKED = ['veto', 'triage', 'conclusion'];
const SUPPORTING = ['roster', 'convocation'];

function fence(value) {
  return '```json\n' + JSON.stringify(value, null, 2) + '\n```';
}

function chainTable(ex) {
  const notes = new Map([
    [ex.roster, 'members with standing in the context, epoch 7'],
    [ex.veto, 'worked entry 1'],
    [ex.otherVeto, 'another member, another decision: concurrent, not in conflict'],
    [ex.triage, 'worked entry 2'],
    [ex.convocation, 'the council triage asked for'],
    [ex.conclusion, 'worked entry 3, the panel order'],
  ]);
  const rows = ex.chain.map((e, i) => `| ${i + 1} | ${e.kind} | \`${E.entryId(e)}\` | ${notes.get(e)} |`);
  return ['| # | kind | entry id | note |', '|---|---|---|---|'].concat(rows).join('\n');
}

function markdownBlocks(ex = buildExamples()) {
  const blocks = { decision: fence(ex.decision), chain: chainTable(ex) };
  for (const name of WORKED.concat(SUPPORTING)) blocks[name] = fence(ex[name]);
  return blocks;
}

if (require.main === module) {
  const ex = buildExamples();
  if (process.argv.includes('--markdown')) {
    const blocks = markdownBlocks(ex);
    for (const [name, text] of Object.entries(blocks)) process.stdout.write(`<!-- ${name} -->\n${text}\n\n`);
  } else if (process.argv.includes('--json')) {
    process.stdout.write(JSON.stringify({ decision: ex.decision, chain: ex.chain }, null, 2) + '\n');
  } else {
    process.stdout.write(`decision ${E.hash(E.canonical(ex.decision))}\n${E.canonical(ex.decision)}\n\n`);
    for (const e of ex.chain) process.stdout.write(`${e.kind} ${E.entryId(e)}\n${JSON.stringify(e, null, 2)}\n\n`);
  }
}

module.exports = { buildExamples, markdownBlocks, WORKED, SUPPORTING, SEED, CONTEXT };
