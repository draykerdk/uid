# One entry of the veto chain

> **Status:** Working research baseline toward the base MVP (format version 0). This specification provides a concrete starting point to build and test against; it is evolvable and replaceable, and may be superseded or discarded if a stronger design proves better in practice.

Draft specification of one entry in the [veto chain](https://github.com/draykerdk/uid#the-veto-chain): its fields, what is signed, what is public and what is sealed. Format version 0. It answers [open function #5](https://github.com/draykerdk/uid/issues/5) and is written so that Dk, Dk Personal, Dk Network, the member councils and the governance can be designed against a concrete shape, and so that the promise that a veto cannot be lost, forged or quietly ignored can be checked against something.

Nothing here runs. The veto chain does not exist yet, and no zero-knowledge proof system has been chosen. Reference code in [`tools/veto-chain-entry`](https://github.com/draykerdk/uid/tree/master/tools/veto-chain-entry) builds the worked entries of section 9 and checks them against the rules of section 7, so that the examples and the rules cannot drift apart. It checks everything except the proof of standing, which it cannot check until a proof system is chosen.

## 1. What an entry is

An entry is one signed record, appended to the chain and never changed. It points at the entries its signer had already seen, so erasing or altering it breaks every entry that follows. This draft specifies six kinds:

| kind | what it records | who signs |
|---|---|---|
| `roster` | the root of the members with standing in a context, for one epoch | a roster key of the context |
| `veto` | a veto, absolute or contextual, with its grounds | the member, with a one-time key and a proof of standing |
| `triage` | the outcome of the advanced triage of one veto, with its reasons | a triage key of the context |
| `convocation` | the member council that a triage or a member convenes, and how it was composed | a composer key of the context (Dknowledge), **or** a member with standing in the context (`GOVERNANCE §3.3`) |
| `conclusion` | what the council concluded, the panel order, with its reasons | council members, each with a one-time key and a proof that they sit on that council |
| `execution` | that the operational layer carried out the decision, recording its causal `prev` so any node can distinguish an *unaware* execution from an *ignored* veto | an executor key of the context |

Mandate revocations and constitutional ratification signatures will need kinds of their own (section 11). They will use the same envelope.

The worked example in section 9 is invented: a commons decides to close a shared workshop on Saturdays, one member vetoes it, triage escalates, and a council orders a narrower scope.

## 2. The envelope

Every entry is a JSON object with these fields. A field marked "kind" appears only in the kinds that use it.

| field | meaning |
|---|---|
| `v` | format version, `0` for this draft |
| `kind` | one of the kinds above |
| `context` | the context the entry belongs to: whose roster gives standing, whose triage reads sealed grounds |
| `subject` | the address of the contested decision (section 3); every entry about one veto carries the same subject |
| `prev` | the ids of the entries the signer had seen and that nothing else it had seen points to yet, sorted (section 6) |
| `refs` | kind: the ids of the entries this one answers; each must be among the ancestors reached through `prev` |
| `supersedes` | kind: the id of an earlier entry of the same author that this one replaces |
| `grounds` | `veto`: intention, motives, scope, facts (section 4) |
| `standing` | `veto`, `conclusion`: public statements, each with its proof (section 5) |
| `outcome`, `reasons`, `read`, `effect` | `triage`: the outcome, the reasons per safeguard, which sealed fields were read, the effect on the decision |
| `council` | `convocation`: the council's root, size, the number of members who must sign its conclusion, and how it was composed |
| `order`, `reasons` | `conclusion`: the panel order and why |
| `execution` | `execution`: `{action, status}` recording what the operational layer carried out under `subject` |
| `signed_at` | when the signer says they signed. A claim, not a fact: nodes do not trust it and the order of the chain never depends on it |
| `signatures` | one or more `{key, sig}` |

**Encoding.** Canonical JSON: object keys sorted at every depth, no whitespace, strings escaped as JSON does, and numbers only as integers. For the values it accepts this is the JSON Canonicalization Scheme of RFC 8785. Floats are refused, so two implementations cannot print one differently. Deterministic CBOR may replace it (section 11).

**Identity.** The id of an entry is `sha256:` followed by the hex SHA-256 of the canonical encoding of the entry without its `signatures` field. Every other field is covered, sealed fields included.

**Signature.** Each signature is Ed25519 over the bytes of `veto-chain/v0/entry`, a newline and the id. The prefix keeps a signature made for the chain from being valid anywhere else. Keys are written `ed25519:` followed by the hex public key. Signing the id rather than the full bytes lets a node attest or relay an entry by its id. Attestations of the nodes that checked an entry travel beside it, never inside it: they would change its id.

**Signatures and a quantum computer.** Ed25519 falls to Shor's algorithm. A forger with a large enough quantum computer could sign new entries under any key already published, and the keys worth forging are the long-lived ones: roster, triage and composer keys. A one-time key of a veto has signed once, and a second veto under its standing statement shows as equivocation (section 8). Entries already in the chain cannot be changed: their ids are SHA-256 hashes held by every node, and a 256-bit hash keeps its margin. Version 1 adds a post-quantum signature beside Ed25519, ML-DSA-65 (FIPS 204) or the hash-based SLH-DSA (FIPS 205), and a node requires both, so that an entry stays unforgeable while either scheme holds.

**What is signed, public and sealed.**

| part | signed | public | can be sealed |
|---|---|---|---|
| `v`, `kind`, `context`, `subject` | yes | yes | no |
| `prev`, `refs`, `supersedes` | yes | yes | no |
| `grounds.intention`, `grounds.motives` | yes | unless sealed | yes |
| `grounds.scope` | yes | yes | no: the layer that would execute the decision reads it to know what it holds |
| `grounds.facts`, each fact | yes | unless sealed | yes, one by one |
| a sealed field: recipient, ephemeral key, nonce, ciphertext, commitment | yes | yes | — |
| `standing`: statement and proof | yes | yes | no; the proof reveals nothing about the signer by construction |
| triage `reasons`, `read`, `effect`; conclusion `order`, `reasons` | yes | yes | no in this draft (section 11) |
| `signed_at` | yes | yes | no |
| `signatures` | no, they sign the rest | yes | no |

## 3. The address of the contested decision

`subject` is the cryptographic address of the decision the veto contests. In the Dk Network architecture every function, module and block of information will have an address derived from a signature. Until that exists, this draft uses the SHA-256 of the canonical record of the decision as it was published: what was decided, by which function, in which context, and when it was published.

Three consequences follow. A veto points at exactly one decision, never at a topic. A decision changed after the veto has a new address, so the revision is visible: the old address keeps its veto, and the new one starts clean only if nobody vetoes it again. And every entry about the veto (triage, convocation, conclusion) carries the same subject, so an execution layer about to carry out a decision finds everything concerning it by one lookup.

The subject also appears inside the standing statement (section 5), so a proof of standing made for one decision cannot be moved to another.

## 4. The grounds

A veto carries its real justification in four fields:

- `intention`: what the member wants to keep or to prevent;
- `motives`: why;
- `scope`: which `action` is contested, who is `affected`, and the `cost_of_interrupting` it for others;
- `facts`: one or more facts or conditions the veto rests on, each with its source where it has one.

Each field is either public, `{"value": ...}` (non-empty), or sealed. A veto with empty strings, no facts, or any of the four fields missing is refused: anonymity protects the person, never the absence of reasons.

**What can be sealed.** Intention, motives and any fact, one by one, can be sealed so that only the triage of the context reads them: details that touch someone's body, home or private context. The scope cannot. It says what the veto contests, and the layer that would execute the decision has to read it to know what to hold. The author should seal as little as the grounds allow: a sealed field is weighed by triage, but nobody else can examine it, and sealing also hides what would let others recognise the author.

**How a field is sealed.** The author generates an ephemeral X25519 key, agrees a secret with the triage sealing key of the context, derives a key with HKDF-SHA256 (the info binds the ephemeral key and the recipient), and encrypts the canonical encoding of `{salt, value}` with AES-256-GCM. The sealed field publishes:

```
{ "sealed": true, "for": <triage sealing key>, "epk": <ephemeral key>, "nonce": ..., "ciphertext": ..., "commitment": <sha256 of a domain prefix, the salt and the value> }
```

The commitment lets triage record exactly what it read (the `read` field of the triage entry) and lets the author show a council exactly what they sealed, without anyone else learning it. When triage unseals a field, it **must** verify that the decrypted `{salt, value}` matches `commitment` before accepting or recording it. The 32-byte salt keeps a short value, a yes or a date, from being guessed by hashing candidates, with a margin of 128 bits even against a quantum search. The signature covers the ciphertext and the commitment, so the sealed content cannot be swapped after signing.

A node checks that every sealed field is addressed to a sealing key the context's triage holds. A triage entry must list the commitment of every sealed field of the veto it answers: triage cannot pass over sealed grounds without that being visible.

**Sealing and post-quantum transition.** Because the chain is append-only and replicated on every node, sealed fields copied today can be stored and attacked later once large quantum computers exist (*harvest now, decrypt later*). Version 0 is a prototype and test-network format (using X25519, available in standard runtimes without extra dependencies) and should carry only synthetic or non-sensitive test grounds. Before carrying real personal sealed grounds in production, version 1 upgrades sealing to hybrid key encapsulation (`X25519 + ML-KEM-768`, FIPS 203) and adds post-quantum signatures (`ML-DSA-65` or `SLH-DSA`) alongside Ed25519 so protection holds while either scheme holds. AES-256-GCM and the 32-byte salted SHA-256 commitment already maintain a ~128-bit margin against quantum search.

## 5. Standing without identity

The entry proves that its signer is a member with standing in the affected context without revealing which member. The construction is the one Semaphore made common; the proof system is left open (section 11, question 1).

**Rosters.** Every member holds a secret, kept on their own devices. Their identity commitment is a hash of it. The members with standing in a context at an epoch form a roster: the Merkle root of their identity commitments is published in a `roster` entry, signed by a roster key of the context. The roster publishes the root and the size, never the list.

**The statement.** A veto carries one public statement:

| field | meaning |
|---|---|
| `context`, `epoch` | the roster the signer belongs to |
| `root` | that roster's Merkle root, which must be the root of a `roster` entry among the veto's ancestors |
| `subject` | the contested decision, the same as the entry's |
| `nullifier` | a hash of the member's secret and the subject |
| `binds` | the one-time key that signs this entry |

**The proof** will show, in zero knowledge: I know a secret whose identity commitment is a leaf under `root`; `nullifier` is computed from that secret and `subject`; and I chose `binds`. It reveals nothing else.

**What follows from it.**

- *A person counts once.* The nullifier is the same every time one member vetoes one decision, and unrelated across decisions. A second veto from the same member on the same decision is visible as such without anyone learning who they are (section 8). A member who wants to restate their veto signs a new one that `supersedes` the first.
- *The proof cannot be reused.* It is tied to the decision through `subject` and to this entry through `binds`: the one-time key signs the entry, and that key appears in the proof's public statement. Copying the proof onto another entry or another decision fails.
- *Nothing links two vetoes of one member.* The one-time key is used once; the nullifier changes with the decision.

**Councils.** A council sits only for its question. The `convocation` entry publishes the Merkle root of its members' identity commitments. Each member who signs the conclusion adds a statement against that root, with a nullifier over their secret and the id of the convocation, so a member signs once and stays anonymous to readers of the chain.

**What a node can check today.** That the root comes from a roster the entry descends from, with the same context and epoch; that the statement's subject and context are the entry's; that `binds` is the key whose signature verifies. It cannot verify the proof. The worked entries carry `"system": "unspecified"` and a placeholder in its place.

**Absolute vetoes.** An absolute veto over one's own life and one's own personal Dk uses the same envelope with `"veto": "absolute"`. Its standing statement will have to prove something different: that the signer is the person the decision concerns, not merely a member of a context. That requires the decision record to carry a commitment to that person, which this draft leaves open (section 11).

## 6. Previous entries, references and revisions

The issue that opened this function asks for "the hash of the previous entry". This draft carries several. A device signing offline, or a node on one side of a partition, cannot know what the other side appended meanwhile. With a single previous hash, two valid entries signed apart point at the same predecessor and the chain forks. The [partition experiment in Dk Network](https://github.com/draykerdk/dk-network/blob/master/experiments/veto-partition/REPORT.md) found exactly that in every one of 200 simulated runs, and in none of 600 runs when `prev` lists every head the signer knew.

So `prev` is the sorted list of the entries the signer had seen and that nothing else it had seen points to yet. It is never empty, except in the first roster of a context. Entries signed apart are concurrent, not in conflict: the next entry that sees both points at both. Order comes from these links, never from `signed_at`. An entry signed offline keeps its place because its `prev` was fixed when it was signed.

`refs` names the entries an entry answers. A triage names the veto it weighs; a convocation, the triage that asked for it; a conclusion, the veto, the triage and the convocation. Each must be an ancestor through `prev`: an entry answers only what its signer had seen.

`supersedes` replaces an earlier entry of the same author: a veto under the same nullifier, or a triage or conclusion answering the same entries. The earlier entry stays in the chain.

## 7. What a node checks

Before it stores, attests or relays an entry, a node checks, in this order:

1. **Version and kind** known; otherwise refused (`kind`).
2. **Shape**: context, `signed_at`, `subject` as an address (`shape`, `subject`); `prev` sorted, without repeats and not empty (`prev-shape`).
3. **Signatures**: each verifies over the id, and no key signs twice (`signature`).
4. **Previous entries held.** If any is missing, the entry is kept aside, not refused, and checked again when they arrive (`missing-prev`). Nothing valid is dropped because it arrived early.
5. **References** are ancestors (`refs-not-ancestor`) and of the expected kinds (`refs-kind`); `supersedes` names an earlier entry of the same author (`supersedes`).
6. **Rules of the kind:**
   - `roster`: root, epoch and size well formed (`roster`); signed only by roster keys of the context (`roster-signer`).
   - `veto`: the four grounds present and well formed (`grounds`); the scope public (`scope-sealed`); every sealed field addressed to a triage sealing key (`sealed-recipient`); one standing statement (`standing`) whose root is the root of an ancestor roster of the same context and epoch (`standing-root`), whose subject and context are the entry's (`standing-statement`), and which binds the signing key (`standing-binding`); signed by that key alone (`unbound-signer`), since any other key, a member's long-term key for one, would say who signed. Then the proof, once a proof system exists.
   - `triage`: answers exactly one veto on the same subject; an outcome among `adjust` (an exception, a narrower scope or a revision of the rule), `bounded-test`, `not-passed` (the veto stays in the record and can be reconsidered when new evidence appears), `escalate` (to a member council) and `hold` (more evidence is needed) (`outcome`); reasons for each of the five safeguards, verification, interpretation, detection, proportion and recourse (`reasons`); every sealed commitment of the veto listed as read (`sealed-unread`); signed only by triage keys of the context (`triage-signer`).
   - `convocation`: answers one `triage` or one `veto` on the same subject (`refs-kind`, `subject`); the council's root, size, `min_signers` between one and the size, and a description of its composition (`council`); signed either by a composer key of the context (`composer-signer`) or directly by a member with a valid standing statement against an ancestor roster (`GOVERNANCE §3.3`), so no single key can block human recourse.
   - `conclusion`: answers one `convocation`, one `veto` and (when the council was convened from triage) the `triage` linking them, all sharing `entry.subject` (`refs-kind`, `subject`); an order bound to the subject that names its adjustment, `exception`, `narrower-scope`, `new-test`, `revision` or `none` (`order`), and reasons (`reasons`); each standing statement against the council root and the convocation (`standing-statement`), binding a key that signed (`standing-binding`); at least `min_signers` distinct nullifiers (`signers`); every signature bound by one of its statements (`unbound-signer`).
   - `execution`: records `{action, status}` carried out by the operational layer on `subject` (`execution`), signed by an executor key of the context (`executor-signer`), with `prev` recording the causal state known at execution time so any node can distinguish an *unaware* execution from an *ignored* veto.

The reference validator returns these names. Acceptance by the network, at least three independent nodes checking and attesting an entry, is a rule of Dk Network and is not part of the entry.

The signatures on a conclusion are not votes. A council's conclusion weighs by its reasons. The signatures say that this text is what the council concluded, and `min_signers` only sets how many of its members must say so before a node takes the text as the council's.

## 8. Conflicts

Conflicting histories are kept and made visible, never resolved by majority, and taken to a member council. This draft names two:

- **equivocation**: two different vetoes under the same nullifier, one member on one decision, where neither transitively supersedes the other;
- **divergent answer**: two different entries of the same kind answering the same entries, two triage outcomes on one veto or two conclusions of one council, where neither transitively supersedes the other.

Two entries that only share previous entries, signed apart by different people, are concurrency, not conflict. The reference code reports conflicts with `findConflicts`. In the Dk Network experiment, equivocation signed across a partition surfaced in every run once the sides reconnected.

## 9. Worked entries

The decision, as it was published. Its address, the SHA-256 of this record in canonical form, is the `subject` of every entry below.

<!-- worked-decision -->
```json
{
  "context": "ctx:workshop-commons",
  "by": "fn:workshop-scheduling",
  "decision": "Close the shared workshop on Saturdays from 2027-01-09, to concentrate maintenance on that day.",
  "published": "2026-12-01"
}
```

The chain, in the order the entries were appended. Every id is the hash of its entry without signatures.

<!-- worked-chain -->
| # | kind | entry id | note |
|---|---|---|---|
| 1 | roster | `sha256:34db7c55c8f0969abab316e2d465df43c834d11caa0e71c4283a2cfa974965cf` | members with standing in the context, epoch 7 |
| 2 | veto | `sha256:6dbe2b926c703acdf7a54d46b3709b1ce23d7e9e942a251a91b9b3a89c15cbe7` | worked entry 1 |
| 3 | veto | `sha256:925e48f704e0e14fe364602fbfa37dcada6c76bfc0c659fec43176afc3511971` | another member, another decision: concurrent, not in conflict |
| 4 | triage | `sha256:bb07f7d73e1886e3ea8ab02e7ba5f74b3d426245d4cf2ea6e45eaa47fadf08dd` | worked entry 2 |
| 5 | convocation | `sha256:911253d90d46a6760b687e24894b6dd0b24954e360019b952118faf5bfe42123` | the council triage asked for |
| 6 | conclusion | `sha256:4e57b1ed2b42064e27fe73b6c9a8bf96f9c8af95d852238598e53a91b3a86ed5` | worked entry 3, the panel order |

### 9.1 The veto

A member who can only come on Saturdays vetoes the closure. The scope and two facts with their sources are public. The third fact touches the member's health, so it is sealed for the triage of the context. In this invented example it reads "I have a weekday medical treatment that keeps me from coming on weekdays until at least June 2027." Nobody but triage can read it. The standing statement proves membership in the roster of epoch 7 without saying which of its twelve members signed. `prev` is the roster: it was the only entry the device had seen.

<!-- worked-entry: veto -->
```json
{
  "v": 0,
  "kind": "veto",
  "veto": "contextual",
  "context": "ctx:workshop-commons",
  "subject": "sha256:6a5d97a7cea5f85172eb117e6c565a94c464c4d1679158cbbb535892a4dd9343",
  "prev": [
    "sha256:34db7c55c8f0969abab316e2d465df43c834d11caa0e71c4283a2cfa974965cf"
  ],
  "grounds": {
    "intention": {
      "value": "Keep the workshop usable for the members who can only come on Saturdays."
    },
    "motives": {
      "value": "For some of us Saturday is the only day the workshop can be reached. Closing it on Saturdays removes our access to the tools altogether, not on one day of the week."
    },
    "scope": {
      "value": {
        "action": "Closing the shared workshop on Saturdays from 2027-01-09.",
        "affected": "Members of the workshop commons who work on weekdays during the opening hours.",
        "cost_of_interrupting": "The maintenance shift planned for Saturdays would need another slot, and the volunteers who planned it would have to change their week."
      }
    },
    "facts": [
      {
        "value": "Weekday opening hours are 09:00 to 17:00 (published schedule of the workshop commons)."
      },
      {
        "value": "In the last twelve weeks, 148 of 477 recorded sessions took place on Saturdays (attendance record of the workshop commons)."
      },
      {
        "sealed": true,
        "for": "x25519:9920cc363ed0f2117f3c3484af26aff205e0396b9bcd54e05c93d28c36aebb57",
        "epk": "x25519:4ba27d49026e13edb01adf320496928725261058336c1b21ae55aedfe6a73808",
        "nonce": "f752f1129c3cc2bd01a1b9f3",
        "ciphertext": "EfTZSQZqXt7o8TJ3YZvokwj2lEcCg1/8ezXe20a6/iTQ0kb4HHAUXx81dUWJwHFWswIdnrjBeZW9zwJLSYFJME6g6dWO7wkSIz+c7ujTzKahAvFQs57U0XCtwPzgGQFAaSt3qdKscZqo4vBBzWOm2vWq3/kEwrVGqoETFRMxjgNMr4A+iuvOfxhn/QTKhMz0HH/rf+/3ROI7rT7sZs7S82+I1BAGa12UH/aq2cH4dy15etBNx7PF4YccrVyn34x9DKILV+virDrkhCWQ3Y061y4=",
        "commitment": "sha256:fdd2725afaf1417156e6523f4c39bb481024230b7b7c008a8a169ba415740d94"
      }
    ]
  },
  "standing": [
    {
      "statement": {
        "context": "ctx:workshop-commons",
        "epoch": 7,
        "root": "sha256:9e6dfec68c9a3fce87c4e496d82a20bdca52be50a40d355b55969ee8dd5ead4b",
        "subject": "sha256:6a5d97a7cea5f85172eb117e6c565a94c464c4d1679158cbbb535892a4dd9343",
        "nullifier": "sha256:b531b66161f7b1bf8e765b7d6aa2599175190eef7f5bd11950cc0795fa10b16b",
        "binds": "ed25519:80335552c1b9351d9a19c6a6cf389485e626bc1be1b4508f32d7d8760decad2b"
      },
      "proof": {
        "system": "unspecified",
        "value": "PLACEHOLDER: no zero-knowledge proof system has been chosen yet (open question 1)"
      }
    }
  ],
  "signed_at": "2026-12-03T18:40:00Z",
  "signatures": [
    {
      "key": "ed25519:80335552c1b9351d9a19c6a6cf389485e626bc1be1b4508f32d7d8760decad2b",
      "sig": "9f09df702da01bdbb90b853e454b2be809d91b649e834efcdec44cc8e7ac1d36a9e7a2ec615064ef792011d616374869f5df89128c709eca6bc2155eb0e3e20b"
    }
  ]
}
```

### 9.2 The triage outcome

Triage verifies the public facts against the records, reads the sealed fact, and answers each of the five safeguards. The grounds hold, but the adjustment trades one group's access against another group's commitments, which triage does not settle alone, so the outcome is `escalate`. `read` lists the commitment of the sealed fact. `effect` holds the closure while the council examines it. `prev` lists both vetoes the triage node had seen: they were signed apart, and both are its predecessors.

<!-- worked-entry: triage -->
```json
{
  "v": 0,
  "kind": "triage",
  "context": "ctx:workshop-commons",
  "subject": "sha256:6a5d97a7cea5f85172eb117e6c565a94c464c4d1679158cbbb535892a4dd9343",
  "refs": [
    "sha256:6dbe2b926c703acdf7a54d46b3709b1ce23d7e9e942a251a91b9b3a89c15cbe7"
  ],
  "prev": [
    "sha256:6dbe2b926c703acdf7a54d46b3709b1ce23d7e9e942a251a91b9b3a89c15cbe7",
    "sha256:925e48f704e0e14fe364602fbfa37dcada6c76bfc0c659fec43176afc3511971"
  ],
  "outcome": "escalate",
  "reasons": {
    "verification": "Opening hours confirmed against the published schedule. The Saturday share confirmed against the attendance record: 148 of 477 sessions. The sealed fact was read. It is consistent with the stated motive, and triage did not check it against medical records, which it does not open.",
    "interpretation": "The grounds bring information the decision did not consider: it counted Saturday sessions as movable, and for some members they are not. This is within the scope the veto claims.",
    "detection": "No other veto on this decision repeats these grounds, and the record shows no sign of coordinated or fabricated grounds.",
    "proportion": "A bounded test that keeps part of Saturday open is preferable to withdrawing the decision. Any adjustment moves the maintenance shift, which is a commitment of the maintenance volunteers.",
    "recourse": "An adjustment trades the access of one group against the commitments of another. Triage does not settle trade-offs between groups, so a member council is convened."
  },
  "read": [
    "sha256:fdd2725afaf1417156e6523f4c39bb481024230b7b7c008a8a169ba415740d94"
  ],
  "effect": {
    "state": "held",
    "scope": "The Saturday closure does not take effect while the council examines it."
  },
  "signed_at": "2026-12-05T10:00:00Z",
  "signatures": [
    {
      "key": "ed25519:bc83bdda774e37cf6c8e3da617e30dad778ade052858787174e34cd5851052b4",
      "sig": "893b2bc210b5feac2f57792f7ac26e03b4d2bb81381e858bde4f593eccd11d4cedc87304d7764c3a9bb0994b15705116b5d313674df9b1ab4da885367e554205"
    }
  ]
}
```

The council it convenes. Dknowledge composes it from recorded criteria, and its conclusion needs the signatures of three of its five members.

<!-- supporting-entry: convocation -->
```json
{
  "v": 0,
  "kind": "convocation",
  "context": "ctx:workshop-commons",
  "subject": "sha256:6a5d97a7cea5f85172eb117e6c565a94c464c4d1679158cbbb535892a4dd9343",
  "refs": [
    "sha256:bb07f7d73e1886e3ea8ab02e7ba5f74b3d426245d4cf2ea6e45eaa47fadf08dd"
  ],
  "prev": [
    "sha256:bb07f7d73e1886e3ea8ab02e7ba5f74b3d426245d4cf2ea6e45eaa47fadf08dd"
  ],
  "council": {
    "root": "sha256:fde10fb8825b084259b95072184364f84c1c7cc3785e1a60643c5925bc6022e3",
    "size": 5,
    "min_signers": 3,
    "composition": "Members most affected by the decision and members best informed about it (maintenance volunteers, keepers of the attendance record), composed by Dknowledge from recorded criteria. No member drawn by lot."
  },
  "signed_at": "2026-12-05T12:00:00Z",
  "signatures": [
    {
      "key": "ed25519:d606a694a6a26221f85701b89e15c3b7ef5aaf23240edc1d8b0b8d5eb552205d",
      "sig": "7fef07f279d162e51fab4fcc788dd831b8bc78d3307deb8c15d4efb45d3da1a5517c71993760f1a97859148625fbfcb03f244c0945976d22ae105d22b5a5860b"
    }
  ]
}
```

### 9.3 The panel order

The council examines the grounds with Dk and orders a narrower scope: the workshop stays open on Saturday mornings for eight weeks, as a bounded test, with a review date. Three of the five members sign, each with a one-time key and a statement against the council root, under a nullifier scoped to this convocation.

<!-- worked-entry: conclusion -->
```json
{
  "v": 0,
  "kind": "conclusion",
  "context": "ctx:workshop-commons",
  "subject": "sha256:6a5d97a7cea5f85172eb117e6c565a94c464c4d1679158cbbb535892a4dd9343",
  "refs": [
    "sha256:6dbe2b926c703acdf7a54d46b3709b1ce23d7e9e942a251a91b9b3a89c15cbe7",
    "sha256:911253d90d46a6760b687e24894b6dd0b24954e360019b952118faf5bfe42123",
    "sha256:bb07f7d73e1886e3ea8ab02e7ba5f74b3d426245d4cf2ea6e45eaa47fadf08dd"
  ],
  "prev": [
    "sha256:911253d90d46a6760b687e24894b6dd0b24954e360019b952118faf5bfe42123"
  ],
  "order": {
    "adjustment": "narrower-scope",
    "text": "Keep the workshop open on Saturdays from 08:00 to 13:00 for eight weeks from 2027-01-09, as a bounded test. The maintenance shift moves to Saturday afternoon. Review on 2027-03-06 with the attendance and maintenance records.",
    "binds": {
      "decision": "sha256:6a5d97a7cea5f85172eb117e6c565a94c464c4d1679158cbbb535892a4dd9343",
      "scope": "Saturdays 08:00 to 13:00",
      "until": "2027-03-06"
    }
  },
  "reasons": "The veto's grounds were verified and showed a dependency the decision had not counted. The maintenance volunteers on the council confirmed that the afternoon covers the work. The narrower scope keeps both the purpose of the decision, concentrated maintenance, and the access the veto defends.",
  "standing": [
    {
      "statement": {
        "root": "sha256:fde10fb8825b084259b95072184364f84c1c7cc3785e1a60643c5925bc6022e3",
        "subject": "sha256:911253d90d46a6760b687e24894b6dd0b24954e360019b952118faf5bfe42123",
        "nullifier": "sha256:65ae5118b4f02b3b8b7ae8ef46de9d7a4f1eb4165409444524617a870ccb5e38",
        "binds": "ed25519:3bcd1dce9e29f2d540db9fbdfd0bc8c91a1c3fa79cbbede4f77e45ec4b89439c"
      },
      "proof": {
        "system": "unspecified",
        "value": "PLACEHOLDER: no zero-knowledge proof system has been chosen yet (open question 1)"
      }
    },
    {
      "statement": {
        "root": "sha256:fde10fb8825b084259b95072184364f84c1c7cc3785e1a60643c5925bc6022e3",
        "subject": "sha256:911253d90d46a6760b687e24894b6dd0b24954e360019b952118faf5bfe42123",
        "nullifier": "sha256:2e46f194954fd6bea44b75fd104fbbb545ad1faac74f4d3c02215f347efb075e",
        "binds": "ed25519:fae479c36b69b656797dc1bdc3b370361ff6fc11c693a61eead40b6f5c893d36"
      },
      "proof": {
        "system": "unspecified",
        "value": "PLACEHOLDER: no zero-knowledge proof system has been chosen yet (open question 1)"
      }
    },
    {
      "statement": {
        "root": "sha256:fde10fb8825b084259b95072184364f84c1c7cc3785e1a60643c5925bc6022e3",
        "subject": "sha256:911253d90d46a6760b687e24894b6dd0b24954e360019b952118faf5bfe42123",
        "nullifier": "sha256:98aab59edec816302e5b79009993b197a3e7569b2ce63c78d799d1b4edaf918e",
        "binds": "ed25519:610e2ebf70b70add73f3d9889686c695acacbbba3d30333817a149ca84f9c700"
      },
      "proof": {
        "system": "unspecified",
        "value": "PLACEHOLDER: no zero-knowledge proof system has been chosen yet (open question 1)"
      }
    }
  ],
  "signed_at": "2026-12-06T16:30:00Z",
  "signatures": [
    {
      "key": "ed25519:3bcd1dce9e29f2d540db9fbdfd0bc8c91a1c3fa79cbbede4f77e45ec4b89439c",
      "sig": "056d80e80cb37fa84b1308e51052b7c556508c0081b7d0508d55d936bd42c61a6d7da489d3f6ca9069bcbb6b65711c6ebb543fa06f57de6657ec13fe71f27c0f"
    },
    {
      "key": "ed25519:610e2ebf70b70add73f3d9889686c695acacbbba3d30333817a149ca84f9c700",
      "sig": "25d31e04f0495db58e9a534bc15b1a66b780433361990e2db9f895844332c69f43ee4704dd6ce4626c3173864b652c77b4c99ff1dd2a6bad393b758430e45407"
    },
    {
      "key": "ed25519:fae479c36b69b656797dc1bdc3b370361ff6fc11c693a61eead40b6f5c893d36",
      "sig": "fc3d2161f79def8bd1dafc47825f1ef77caa6a05cd09c69b52bde8bd458a62831e8e60a27c2d45e1c3fae27317c6a02e9977b90b27ad7bbdcf394334be950801"
    }
  ]
}
```

The roster the veto's standing refers to:

<!-- supporting-entry: roster -->
```json
{
  "v": 0,
  "kind": "roster",
  "context": "ctx:workshop-commons",
  "epoch": 7,
  "root": "sha256:9e6dfec68c9a3fce87c4e496d82a20bdca52be50a40d355b55969ee8dd5ead4b",
  "size": 12,
  "prev": [],
  "signed_at": "2026-12-01T00:00:00Z",
  "signatures": [
    {
      "key": "ed25519:81e4a3e2fc23418589ea7984d265e2d351ef7cf60024d51cc1cee4412e328f36",
      "sig": "2bf9f7e1c996d5991adf9ebe25d6c623f499845fd40f660f85baae2aed2ae4b1da025f9bbd78dcd126ab5be91aa382adaeed60faa3979d58bb271f7e0563fd06"
    }
  ]
}
```

Every value that a real implementation draws at random (keys, salts, nonces, members' secrets) is derived here from a public seed, so that anyone can regenerate these entries byte for byte with `node examples.js`, and the triage key that unseals the sealed fact is public too. Never do that outside an example.

## 10. Prior art, and what each would get wrong here

- **Certificate Transparency** (RFC 6962, RFC 9162). Append-only Merkle logs with inclusion and consistency proofs, watched by monitors. Each log has one operator who decides what is included and in what order, may delay inclusion, and can show different views to different clients unless gossip catches it. Here no single node may decide what enters, and the chain has to keep working through a partition. Its entries are also public, and their submitters are identified by their certificates. Inclusion and consistency proofs are worth borrowing, so that a node can prove it holds an entry.
- **Per-author append-only logs** (Secure Scuttlebutt, Hypercore). Signed, hash-linked feeds that replicate offline, close to what a device signing offline needs. The author's key is the feed, so every veto of one member would sit on one linkable feed. A fork within a feed breaks it, and nothing orders entries across authors.
- **Blockchains with a fork-choice rule.** Hash-linked blocks and a total order. Under partition one branch is eventually discarded and its entries have to be resubmitted. Which history wins is decided by a majority of work or stake, which is exactly what the veto chain must not do. They also bring a token, and the chain is meant to run on the Drayker architecture, not on an external token network.
- **Matrix event graphs.** Each event lists several previous events, the same choice as `prev` here. Conflicting room state is then resolved by a deterministic algorithm that picks a winner, and authors are identified. The chain keeps both sides of a conflict and takes them to a council.
- **Git**, the DAF's Phase 0 ledger. A content-addressed graph with merges. Signatures are optional, identities are public, and a branch can be rewritten without its readers noticing unless they hold the earlier hashes.
- **Anonymous credentials** (Idemix, U-Prove, BBS signatures). Prove attributes that an issuer signed, without revealing the holder. Idemix's domain pseudonyms behave like the nullifier here when the domain is the decision. Alone, they make the issuer the authority over standing: a stolen issuer key mints standing, and revoking a credential needs extra machinery. U-Prove tokens become linkable when shown twice. They remain candidates for the proof (section 11).
- **Semaphore.** Membership in a Merkle group of identity commitments, a nullifier per scope, a message bound into the proof: the structure of section 5. Its current circuits use Groth16, which needs a trusted setup, and it assumes that someone manages each group. That is the open question of who publishes rosters.
- **Linkable ring signatures** (LSAG, CLSAG). Prove that one of a listed set of keys signed. The proof grows with the ring, and a context can have thousands of members. The ring lists their public keys. The key image is the same for every signature by one key, so all vetoes of one member would be linkable, unless the tag is scoped to the decision, as traceable ring signatures do.
- **Group signatures.** A group manager can open any signature and name the signer. Whoever held that key could unmask every vetoer, so the chain cannot use them. Accountability comes from the nullifier and from triage, not from opening signatures.

## 11. Open questions

1. **The proof system.** Candidates are a Semaphore-style circuit (with a setup the members can trust, or a scheme without trusted setup), or BBS signatures with pseudonyms scoped to the decision. It must verify fast enough for a node on every hop, and its proof must fit in an entry a phone can sign offline. Its lifetime has to be weighed against quantum attacks on what it protects. Anonymity has to hold for good, so the proof should hide the member against any computation, as perfectly zero-knowledge proofs do; soundness only has to hold until the scheme is replaced.
2. **Rosters.** Who holds the roster keys of a context, how a roster changes, and which epoch a veto may use: the one in force when the decision was published, the latest the signer knew, or any. A member who joins after the decision and is affected by it should not be shut out.
3. **Trust anchors.** How a node learns, and keeps up to date, the roster, triage and composer keys of each context. In the reference code they are given.
4. **Triage keys.** One sealing key per context means whoever holds it reads every sealed ground in that context. A threshold scheme, in which several triage members must cooperate to unseal, would remove that single point. Rotation and the reading of old sealed grounds after it are open.
5. **Re-identification.** Public grounds, their wording and the node where an entry first appears can point to the author. In the Dk Network experiment, the node an offline device reconnects to is the first to see its entry. How much of that the network will hide is open.
6. **Unaware executions.** Recording executions as `execution` entries with `prev` makes any execution concurrent with a veto (*unaware*) distinguishable from one that saw the veto (*ignored*). What follows an unaware execution (automatic rollback, triage or member council) belongs to the operational specification.
7. **Revocations and ratifications.** Mandate revocations and ratification signatures need kinds of their own. A ratification also needs independent keys that no Dk process holds.
8. **Dissent and sealed reasons.** A council member who disagrees may want their dissent recorded beside the conclusion. Some triage reasons may touch the sealed grounds and need sealing too.
9. **Time.** `signed_at` is a claim. Deadlines, such as how long an execution layer holds a decision under a veto that is not yet accepted, need a clock the chain can check.
10. **Encoding.** Canonical JSON is easy to read and to reproduce. Deterministic CBOR (RFC 8949) is more compact and better defined for binary fields. The choice can wait until the proof system fixes the size of the largest field.
11. **Post-quantum version 1.** An ML-DSA-65 signature takes 3,309 bytes and its public key 1,952; an SLH-DSA-128s signature takes 7,856 bytes with a 32-byte key; an ML-KEM-768 ciphertext takes 1,088 bytes. A phone signs and sends that easily, but every node checks it on every hop. Which schemes, and from when version 1 is required, are open, together with a post-quantum form of the threshold triage key of question 4.

## 12. Reference code

[`tools/veto-chain-entry`](https://github.com/draykerdk/uid/tree/master/tools/veto-chain-entry), Node 20 or later, no dependencies:

- `entry.js`: encoding, ids, signatures, identity commitments, nullifiers, the roster's Merkle root, sealing and unsealing. Sealing uses X25519 alone (section 4). The nullifier and identity commitments are plain SHA-256 here; a proof circuit will compute them with a hash it can prove.
- `validate.js`: the checks of section 7 and the conflicts of section 8.
- `examples.js`: the worked chain of section 9.
- `check.js`: checks that the blocks in this document are the ones `examples.js` generates and that each of them validates.

`npm test` runs the tests; `npm run check` checks this document.
