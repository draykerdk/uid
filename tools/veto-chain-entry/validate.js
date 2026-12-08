'use strict';

// What a node checks before it stores, attests or relays an entry of the draft format
// (docs/veto-chain-entry.md, section 7). It cannot verify a zero-knowledge proof, because
// none has been chosen: it checks that the public standing statement is consistent with the
// entry, with the entries it descends from and with the key that signed.
//
// ctx = { store: Map(id -> entry) of the entries the node holds,
//         anchors: { [context]: { roster: [key], triage: { signing: [key], sealing: [key] }, composer: [key] } } }

const E = require('./entry');

const KINDS = new Set(['roster', 'veto', 'triage', 'convocation', 'conclusion', 'execution']);
const OUTCOMES = new Set(['adjust', 'bounded-test', 'not-passed', 'escalate', 'hold']);
const ADJUSTMENTS = new Set(['exception', 'narrower-scope', 'new-test', 'revision', 'none']);
const SAFEGUARDS = ['verification', 'interpretation', 'detection', 'proportion', 'recourse'];
const SCOPE = ['action', 'affected', 'cost_of_interrupting'];
const HASH = /^sha256:[0-9a-f]{64}$/;

const isInt = (n) => Number.isSafeInteger(n) && n >= 0;
const text = (s) => typeof s === 'string' && s.trim().length > 0;

function hasContent(v) {
  if (typeof v === 'string') return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (v && typeof v === 'object') return Object.keys(v).length > 0;
  return false;
}

function isField(f) {
  if (!f || typeof f !== 'object') return false;
  if (f.sealed === true) return ['for', 'epk', 'nonce', 'ciphertext', 'commitment'].every((k) => text(f[k])) && HASH.test(f.commitment);
  return 'value' in f && hasContent(f.value);
}

function groundFields(veto) {
  const g = veto.grounds || {};
  return [g.intention, g.motives, g.scope].concat(Array.isArray(g.facts) ? g.facts : []);
}

function sealedCommitments(veto) {
  return groundFields(veto).filter((f) => f && f.sealed === true).map((f) => f.commitment).sort();
}

function ancestors(prev, store) {
  const out = new Set();
  const stack = prev.slice();
  while (stack.length) {
    const id = stack.pop();
    if (out.has(id)) continue;
    out.add(id);
    const e = store.get(id);
    if (e && Array.isArray(e.prev)) stack.push(...e.prev);
  }
  return out;
}

function validateEntry(entry, ctx) {
  if (!entry || entry.v !== 0 || !KINDS.has(entry.kind)) return { ok: false, problems: ['kind'], wait: false };
  const problems = [];
  const add = (p) => { if (!problems.includes(p)) problems.push(p); };
  const anchors = (ctx.anchors || {})[entry.context] || {};

  if (!text(entry.context) || !text(entry.signed_at)) add('shape');
  if (entry.kind !== 'roster' && !HASH.test(entry.subject || '')) add('subject');

  const prev = entry.prev;
  const prevOk = Array.isArray(prev) && prev.every((p) => HASH.test(p)) &&
    new Set(prev).size === prev.length && prev.join() === prev.slice().sort().join() &&
    (prev.length > 0 || entry.kind === 'roster');
  if (!prevOk) add('prev-shape');

  const id = E.entryId(entry);
  const sigs = Array.isArray(entry.signatures) ? entry.signatures : [];
  const signers = sigs.filter((s) => E.verify(s.key, id, s.sig)).map((s) => s.key);
  if (!sigs.length || signers.length !== sigs.length || new Set(signers).size !== signers.length) add('signature');

  // An entry whose previous entries are not held yet is kept aside, not rejected: it is
  // checked again when they arrive.
  if (prevOk && prev.some((p) => !ctx.store.has(p))) {
    add('missing-prev');
    return { ok: false, problems, wait: problems.length === 1 };
  }

  // A node holds an entry only once it holds its previous entries, so every ancestor of a
  // held entry is held. An entry may answer only entries its signer had seen: its ancestors.
  const seen = prevOk ? ancestors(prev, ctx.store) : new Set();
  const refs = Array.isArray(entry.refs) ? entry.refs : [];
  if (refs.some((r) => !seen.has(r))) add('refs-not-ancestor');
  const referred = (kind) => refs.filter((r) => seen.has(r)).map((r) => ctx.store.get(r)).filter((e) => e.kind === kind);
  const signedOnlyBy = (keys) => signers.length > 0 && signers.every((k) => (keys || []).includes(k));

  const firstNullifier = (e) => (Array.isArray(e.standing) && e.standing[0] && e.standing[0].statement && HASH.test(e.standing[0].statement.nullifier || '')
    ? e.standing[0].statement.nullifier : null);

  if (entry.supersedes !== undefined) {
    const earlier = seen.has(entry.supersedes) ? ctx.store.get(entry.supersedes) : null;
    const n1 = earlier ? firstNullifier(earlier) : null;
    const n2 = firstNullifier(entry);
    const sameAuthor = Boolean(earlier) && earlier.kind === entry.kind && (entry.kind === 'veto'
      ? Boolean(n1 && n2 && n1 === n2)
      : E.canonical(earlier.refs || []) === E.canonical(refs));
    if (!sameAuthor) add('supersedes');
  }

  if (entry.kind === 'roster') {
    if (!HASH.test(entry.root || '') || !isInt(entry.epoch) || !isInt(entry.size) || entry.size < 1) add('roster');
    if (!signedOnlyBy(anchors.roster)) add('roster-signer');
  }

  if (entry.kind === 'veto') {
    const g = entry.grounds || {};
    const facts = Array.isArray(g.facts) ? g.facts : [];
    if (!['absolute', 'contextual'].includes(entry.veto)) add('shape');
    if (!isField(g.intention) || !isField(g.motives) || !isField(g.scope) || !facts.length || !facts.every(isField)) add('grounds');
    // The scope says which action is contested and what interrupting it costs. The layer
    // that would execute the decision has to read it to know what it holds, so it stays public.
    else if (g.scope.sealed === true) add('scope-sealed');
    else if (!SCOPE.every((k) => text((g.scope.value || {})[k]))) add('grounds');
    const sealing = (anchors.triage || {}).sealing || [];
    for (const f of groundFields(entry)) if (f && f.sealed === true && !sealing.includes(f.for)) add('sealed-recipient');

    const st = Array.isArray(entry.standing) && entry.standing.length === 1 ? entry.standing[0].statement : null;
    if (!st) add('standing');
    else {
      const roster = [...seen].map((r) => ctx.store.get(r))
        .find((e) => e.kind === 'roster' && e.root === st.root && e.context === entry.context && e.epoch === st.epoch);
      if (!roster) add('standing-root');
      if (st.subject !== entry.subject || st.context !== entry.context || !HASH.test(st.nullifier || '')) add('standing-statement');
      if (!signers.includes(st.binds)) add('standing-binding');
      // Any other key on a veto, a member's long-term key for one, would say who signed.
      else if (signers.some((k) => k !== st.binds)) add('unbound-signer');
    }
  }

  if (entry.kind === 'triage') {
    const [veto] = referred('veto');
    if (refs.length !== 1 || !veto) add('refs-kind');
    else if (veto.subject !== entry.subject) add('subject');
    if (!OUTCOMES.has(entry.outcome)) add('outcome');
    if (!entry.reasons || !SAFEGUARDS.every((k) => text(entry.reasons[k]))) add('reasons');
    if (veto && E.canonical((entry.read || []).slice().sort()) !== E.canonical(sealedCommitments(veto))) add('sealed-unread');
    if (!signedOnlyBy((anchors.triage || {}).signing)) add('triage-signer');
  }

  if (entry.kind === 'convocation') {
    const [triage] = referred('triage');
    const [veto] = referred('veto');
    const target = triage || veto;
    if (refs.length !== 1 || !target) add('refs-kind');
    else if (target.subject !== entry.subject) add('subject');
    const c = entry.council || {};
    if (!HASH.test(c.root || '') || !isInt(c.size) || !isInt(c.min_signers) || c.min_signers < 1 || c.min_signers > c.size || !text(c.composition)) add('council');
    // A council may be composed by Dknowledge (composer key) OR convened directly by a member
    // with standing in the context (GOVERNANCE §3.3), so no single key can block recourse.
    if (Array.isArray(entry.standing) && entry.standing.length === 1) {
      const st = entry.standing[0].statement || {};
      const roster = [...seen].map((r) => ctx.store.get(r))
        .find((e) => e.kind === 'roster' && e.root === st.root && e.context === entry.context && e.epoch === st.epoch);
      if (!roster) add('standing-root');
      if (st.subject !== entry.subject || st.context !== entry.context || !HASH.test(st.nullifier || '')) add('standing-statement');
      if (!signers.includes(st.binds)) add('standing-binding');
      else if (signers.some((k) => k !== st.binds)) add('unbound-signer');
    } else if (!signedOnlyBy(anchors.composer)) {
      add('composer-signer');
    }
  }

  if (entry.kind === 'conclusion') {
    const convs = referred('convocation');
    const triages = referred('triage');
    const vetoes = referred('veto');
    const [convocation] = convs;
    const [veto] = vetoes;
    const [triage] = triages;
    const hasValidChain = convs.length === 1 && vetoes.length === 1 && (
      (triages.length === 1 && (convocation.refs || []).includes(E.entryId(triage)) && (triage.refs || []).includes(E.entryId(veto))) ||
      (triages.length === 0 && (convocation.refs || []).includes(E.entryId(veto)))
    );
    if (!hasValidChain) add('refs-kind');
    if (convocation && convocation.subject !== entry.subject) add('subject');
    if (veto && veto.subject !== entry.subject) add('subject');
    if (triage && triage.subject !== entry.subject) add('subject');
    if (!entry.order || !ADJUSTMENTS.has(entry.order.adjustment) || !text(entry.order.text) || !entry.order.binds || entry.order.binds.decision !== entry.subject) add('order');
    if (!text(entry.reasons)) add('reasons');
    if (convocation) {
      // Signatures say that this text is what the council concluded. They are not votes:
      // a conclusion weighs by its reasons. Each member signs once, with a one-time key
      // their standing statement binds, under a nullifier scoped to this convocation.
      const convocationId = E.entryId(convocation);
      const counted = new Set();
      for (const s of (entry.standing || [])) {
        const st = s.statement || {};
        const fits = st.root === convocation.council.root && st.subject === convocationId && HASH.test(st.nullifier || '');
        if (!fits) add('standing-statement');
        if (!signers.includes(st.binds)) add('standing-binding');
        else if (fits) counted.add(st.nullifier);
      }
      if (counted.size < convocation.council.min_signers) add('signers');
      const bound = new Set((entry.standing || []).map((s) => (s.statement || {}).binds));
      if (signers.some((k) => !bound.has(k))) add('unbound-signer');
    }
  }

  if (entry.kind === 'execution') {
    if (!entry.execution || !text(entry.execution.action) || !text(entry.execution.status)) add('execution');
    if (!signedOnlyBy(anchors.executor)) add('executor-signer');
  }

  return problems.length ? { ok: false, problems, wait: false } : { ok: true, problems };
}

// Conflicts are kept, never resolved by majority, and taken to a member council.
// - equivocation: two vetoes under the same nullifier (one person, one decision) that differ,
//   where neither supersedes the other;
// - divergent-answer: two entries of the same kind that answer the same entries (two triage
//   outcomes on one veto, two conclusions of one council) where neither supersedes the other.
// Entries that merely share previous entries are concurrency and are not reported.
function findConflicts(entries) {
  const groups = new Map();
  for (const e of entries) {
    let key = null;
    if (e.kind === 'veto' && Array.isArray(e.standing) && e.standing[0]) key = `equivocation ${e.standing[0].statement.nullifier}`;
    else if ((e.kind === 'triage' || e.kind === 'conclusion') && Array.isArray(e.refs)) key = `divergent-answer ${e.kind} ${E.canonical(e.refs)}`;
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  const out = [];
  for (const [key, group] of groups) {
    const ids = group.map(E.entryId);
    const parentOf = new Map();
    for (let i = 0; i < group.length; i++) {
      if (group[i].supersedes) parentOf.set(ids[i], group[i].supersedes);
    }
    const reaches = (fromId, targetId) => {
      let cur = fromId;
      const visited = new Set();
      while (cur && !visited.has(cur)) {
        visited.add(cur);
        const next = parentOf.get(cur);
        if (next === targetId) return true;
        cur = next;
      }
      return false;
    };
    const unresolved = new Set();
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        if (ids[i] === ids[j]) continue;
        if (reaches(ids[i], ids[j]) || reaches(ids[j], ids[i])) continue;
        unresolved.add(ids[i]);
        unresolved.add(ids[j]);
      }
    }
    if (unresolved.size) out.push({ type: key.split(' ')[0], on: key.split(' ').slice(1).join(' '), entries: [...unresolved].sort() });
  }
  return out;
}

module.exports = { validateEntry, findConflicts };
