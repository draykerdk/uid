# UID identity requirements

> **Status:** Working research baseline toward the base MVP. These requirements establish a concrete starting line to implement and test against; proposed criteria and mechanisms may evolve, be revised or be replaced if a stronger approach proves better in practice.

What a unique identity in Drayker must guarantee, and what it must never do. This answers [open function #1](https://github.com/draykerdk/uid/issues/1). It states requirements, not a design: each one is a property a design will have to meet and show, and a place to argue with UID from outside. Nothing here runs. UID is part of the infrastructure still being built, and today people take part through the [DAF](https://github.com/draykerdk/daf).

**How to read it.** Each requirement has a code, a statement, the reason for it, its standing, and its **maturity stage** (`v0.1` test network, `v1.0` full operation, or `post-1.0` upgrade):

- **Stated**: the published architecture already says it. The source is linked. Arguing with it means arguing with the architecture.
- **Proposed**: this document proposes it, to make a stated principle checkable or to close a gap. It is open to argument like any proposal.

Staged targets keep security requirements actionable rather than paralyzing: prototypes and early test networks (`v0.1`) validate protocols before long-lived personal data is carried, while `v1.0` enforces the full constitutional and post-quantum protections required before exiting the founding phase ([GOVERNANCE §6](https://github.com/draykerdk/.github/blob/master/GOVERNANCE.md#6-transition-criteria-exit-from-the-founding-phase)).

## 1. Words

The [UID README](https://github.com/draykerdk/uid#three-distinct-responsibilities) separates the person, the agent authorised to act for them and the record of their contributions, while also defining UID as **the primary application (superapp) and living record** of the member's life inside Drayker, under their control, in which DkApps run and through which the member's personal Dk serves them. The requirements depend on keeping these roles distinct without stripping UID of its application scope:

| word | what it is | what it is not |
|---|---|---|
| **person** | a living human being | — |
| **UID** | that person's identity and primary application shell in Drayker: the fact, established once and kept, that this person is a member, together with the member-controlled living record through which DkApps and personal Dk operate | a key, a single device, a state document, an account or a monolithic score |
| **personhood** | the proof that a UID belongs to one living person who holds no other | a judgement of the person |
| **credential** | a statement about the member that they can prove, such as "member with standing in this context" | the identity itself |
| **key** | a means of control the member holds on their devices | the identity: keys are lost and replaced, the UID stays |
| **identifier** | what another party sees of the member in one relationship | the UID, which no one else sees |
| **record** | contributions and history in a context | a measure of the person's worth |
| **agent** | the member's [personal Dk](https://personal.drayker.org), acting within a mandate | a person: it never holds a UID |
| **collective identity** | a project, organisation or clinic, formed by the UIDs of its members | a person: it never holds personhood |

## 2. What a UID is bound to

**B1. One living person, one UID.** Each UID corresponds to one living person, and no person holds two. Each voice in the network then belongs to a person who exists, which keeps coordinated crowds of fake accounts out of its debates. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)).

**B2. Personhood is multi-factor, certified by people and verified continuously.** Personhood is established by multi-factor biometrics, verified continuously and certified by people at enrolment. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity); [GOVERNANCE §6](https://github.com/draykerdk/.github/blob/master/GOVERNANCE.md#6-transition-criteria-exit-from-the-founding-phase)).

**B3. Bound to the person, not to a thing.** The UID is not bound to a device, a key, a phone number, a document or an account elsewhere. Losing any of them must never lose the UID. A person who loses everything they carry is still the same member. *Proposed*: it follows from the separation of standing and credential (L1).

**B4. No state document required.** Enrolment must not require a document issued by a state. A member may choose to prove a state credential as one factor among others. Membership needs no approval and costs no money; a document requirement would shut out people without papers, the stateless and the displaced, before any other test. *Proposed*.

**B5. The member owns their biometric data.** The biometric data belongs to the member, who can see what is collected and what it is used for. It is never kept in a central database. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity); [GOVERNANCE §6](https://github.com/draykerdk/.github/blob/master/GOVERNANCE.md#6-transition-criteria-exit-from-the-founding-phase)).

**B6. Raw biometrics never sit in a central store.** Raw biometric samples stay on the member's device (or inside member-controlled encrypted hardware/local context). What circulates on the network is a cryptographic proof or a revocable, fragmented/protected template that cannot be reversed into raw biometrics. *Proposed* (`v1.0`): it makes B5 hold against a breach, not only against a policy.

**B7. Decentralized uniqueness checking without a central biometric database.** Checking that a new member holds no other UID must not rely on a central biometric database or any single operator holding all templates in clear. Verification operates over distributed, fragmented or cryptographically protected primitives (such as multi-party computation over secret-shared templates, certified federation, or zero-knowledge deduplication) coordinated by the network without exposing raw personal biometrics. *Proposed* (`v1.0`; mechanism in section 9, question 1).

**B8. Certifiers stake reputation only for fraud or collusion.** Whoever certifies a UID at enrolment puts part of their own reputation at stake, only for proven fraud or collusion and never for an honest error, so the door stays open to new members. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)).

**B9. No one is excluded by their body.** A person whose biometrics cannot be read, through injury, disability, age or illness, must have another path to personhood with the same standing, such as additional human certification and alternative factors. That path must not mark them as a lesser member. *Proposed* (`v1.0`).

**B10. Continuous verification is member-authorized, not covert surveillance.** "Verified continuously" combines device-local liveness checks and contextual signals the member authorizes (including signals from their own devices, stations or integrated services such as Autonomous Health when opted in), proportionate to the stakes and always transparent to the member, under the [personal Dk](https://github.com/draykerdk/dk-personal#readme)'s rule that personal context serves the member rather than external surveillance. Members may voluntarily attach richer personal, health or contextual records to deepen how their personal Dk protects and assists them, while keeping full visibility and control. *Proposed* as the reading of B2 (`v1.0`).

**B11. Collective identities are formed by persons.** Projects, organisations, clinics and external institutions interacting with Drayker have collective identities formed by the UIDs of the members who compose them; a UID always corresponds to one living person. *Stated* ([component contract](https://github.com/draykerdk/uid/blob/master/.drayker/component.yml)).

**B12. An agent never holds a UID.** A personal Dk acts within a mandate that states its scope, limits and duration and can be revoked; constitutional authority stays with the person. *Stated* ([README](https://github.com/draykerdk/uid#the-agent-and-its-mandate)).

**B13. Personhood resists generated people without blocking global onboarding.** Generated faces, voices, video and injected camera feeds can defeat naive single-factor liveness checks. Enrolment therefore rests on **multi-factor, progressive assurance**: multi-factor biometrics and device/hardware attestations combined with human certification (B2, B8), which may occur in person at Drayker stations, embassies or community points, or through attested distributed verification paths where no physical station is nearby. Certifier reputation staking and anomaly detection deter Sybil rings without imposing a rigid physical bottleneck that would exclude remote newcomers or turn membership into an approval gate. *Proposed* (`v1.0`).

**B14. UID is the primary application and member-controlled living record.** Beyond cryptographic authentication, UID serves as the base superapp shell in which DkApps run (personal Dk, projects, health/Autonomous Health, academy, capacity wallet and local mesh sharing), acting as a durable, portable, member-controlled living record of the member's life and history inside Drayker. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)).

## 3. How a member proves control

**C1. Two independent factors for acts of constitutional authority.** A veto, a ratification signature or the revocation of a mandate needs at least two independent factors: a key on a device the member holds, and the member themselves (a liveness check) or something only they know. *Proposed*.

**C2. Disclose only what the interaction needs.** A member proves the credentials an interaction needs, disclosing nothing else, with zero-knowledge proofs where they serve. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)).

**C3. Personhood is proven only where personhood is the question.** A service that only needs to know "this is the same member as before, in this relationship" gets proof of that, not a proof of personhood. Proofs of personhood are reserved for acts where one person must count once. *Proposed*: every unnecessary proof of personhood is one more place where it can leak or be demanded.

**C4. Keys are separate, revocable, and their revocation is defined under delay.** A member holds separate keys by purpose: device keys, a key per relationship, one-time keys for anonymous acts such as a [veto-chain entry](https://github.com/draykerdk/uid/blob/master/docs/veto-chain-entry.md). Compromising one exposes none of the others. Revoking a key reaches the network as a signed record. The protocol states what happens to what was signed with that key between its compromise, its revocation and the arrival of that revocation at each node: a device can be offline, and a revocation can arrive late. *Proposed*. The README asks for the same case for mandates.

**C5. Proof to outside services without giving them personal data.** A member can prove a credential to services outside Drayker without giving them access to personal data. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity); [component contract](https://github.com/draykerdk/uid/blob/master/.drayker/component.yml)).

**C6. No single provider has to be online.** Proving control, signing and being verified must not depend on one service or one operator being reachable. A device that is offline can sign, as the veto chain requires, and the proof is checked when it reconnects. *Proposed*.

**C7. Members keep access when the network is flooded.** Under a flood, access is governed by [Living Cryptography](https://github.com/draykerdk/living-cryptography#readme) and [uPOW](https://github.com/draykerdk/living-cryptography/blob/master/docs/upow.md). Each active member holds a per-person quota of access attempts per period, presented through unlinkable single-use tokens (P1, P4), so a botnet cannot crowd members out of the common floor (H5). *Proposed* (`v1.0`).

**C8. Staged post-quantum durability for long-lived records.** Every cryptographic primitive in UID is versioned for crypto-agility. Prototypes (`v0.1`) may validate flows with standard classical primitives on non-sensitive test data. Before carrying real long-lived personal records (`v1.0`), key agreement and sealing of persistent data (such as sealed veto grounds and protected biometric templates) use hybrid classical + post-quantum schemes (`X25519 + ML-KEM`) and post-quantum signatures (`ML-DSA` or `SLH-DSA`). Post-quantum anonymous credentials and blind tokens are adopted progressively as standardized constructions mature (`post-1.0`), rather than blocking earlier phases while keeping statistical/perfect zero-knowledge hiding as the target property. *Proposed*.

## 4. Separation and pseudonymity

**P1. Separate identifiers for separate relationships.** A member appears under a different identifier in each relationship and context, and identifiers are not correlatable by default. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)).

**P2. Anonymity before other members remains possible.** What other members see stays minimal, and before them a member can act anonymously, as in the justified veto, while proving standing. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)).

**P3. One person counts once, even anonymously.** Where one person must count once, such as a veto on one decision, a ratification or a vote on a value choice, the proof shows uniqueness within that question without showing who. In the veto-chain specification this is the nullifier, the same for one member and one decision and unrelated across decisions. *Proposed*: B1 and P2 together demand it.

**P4. No global identifier is visible.** The UID itself is never shown to services or to other members. Only identifiers derived for one relationship are. *Proposed*.

**P5. Only the member links their identifiers.** Two identifiers of one member are linked only when the member proves they hold both. No operator, no Dk process and no council can link them on its own, and no one can unmask an anonymous act. Accountability for anonymous acts comes from uniqueness (P3), from the grounds they must carry and from triage, not from the power to unmask. *Proposed*.

**P6. Metadata counts as much as identifiers.** Distinct keys alone do not prevent every form of correlation (*stated*, [README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)). Each protocol of UID must state which metadata it exposes (timing, network address, device, the node where an act first appears) and to whom. *Proposed*.

**P7. Room outside attribution.** Privacy includes room to rest, reconsider and keep personal exploration outside public attribution. *Stated* ([README](https://github.com/draykerdk/uid#personal-authority-and-review)).

**P8. A failed request goes back to its holder, not to the public.** In the Living Cryptography design, a failed or violating request leads back to the UID that made it, and its holder is informed and helped to resolve it. That link must reach the holder and the processes that protect the network, never other members or services. *Proposed* as the boundary of what [Living Cryptography](https://github.com/draykerdk/living-cryptography#readme) states.

## 5. How contribution history attaches

**H1. Records are contextual and are not a score.** Records of a member concern evidence of contribution within a domain. Expertise in one field does not establish authority in another, and no single score measures a person's worth. *Stated* ([README](https://github.com/draykerdk/uid#contributions-in-context)).

**H2. Reputation of work is never bought or transferred.** The reward, earned by funding or by lending capacity, is the only transferable reputation, and it carries no governance weight. *Stated* ([README](https://github.com/draykerdk/uid#contributions-in-context)).

**H3. Records keep enough context to be evaluated and corrected.** *Stated* ([README](https://github.com/draykerdk/uid#contributions-in-context)). *Proposed* on top of it: a member can see every record about them and contest it, and a correction is recorded beside what it corrects, never written over it.

**H4. History attaches where it was earned, and travels by proof.** A record attaches to the identifier of the context where the work was done. To use it elsewhere, the member proves facts about it ("twelve validated deliveries in this domain") without linking their identifiers and without revealing the items. *Proposed*: it reconciles H1 with P1.

**H5. History never conditions basic rights.** Base representation, the veto and membership never depend on a record or on the state of a credential. The common floor belongs to every active member to the extent the infrastructure can sustain it; while it cannot, access goes through a queue weighted by context, and reputation weighs only on what remains scarce. *Stated* ([README](https://github.com/draykerdk/uid#contributions-in-context); [Distributed Support](https://support.drayker.org)).

**H6. The DAF's history enters as contextual history.** When UID enters use, the history of deliveries recorded in the DAF's Phase 0 enters the UIDs of those who made it as contextual history, and it does not change base representation. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)). *Proposed* on top of it: that history is public and recorded under names, so the member claims it once, with proof that they control the account or the keys that made it, and chooses the context identifier it attaches to. Claiming it must not force their other identifiers to become public.

## 6. When an identity is lost

Losing a device, having keys stolen, being locked out by someone else, being found with two UIDs, leaving and dying are different events and need different answers.

**L1. Standing is not the state of a credential.** A member's standing is distinct from the state of a credential. Lost keys, compromised devices and contested access lead to recovery and human recourse. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity); [GOVERNANCE §6](https://github.com/draykerdk/.github/blob/master/GOVERNANCE.md#6-transition-criteria-exit-from-the-founding-phase)).

**L2. No automated erasure.** Automated enforcement must not erase the person or make their basic rights contingent on a technical record. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)).

**L3. Recovery restores the same UID.** Recovery binds new keys to the same UID through personhood again: the member is verified and certified by people, as at enrolment. It is never done by issuing a second UID. A recovery is announced as a signed record and takes effect after a waiting period, during which any of the old keys can object. Recovery contacts the member chose beforehand can speed it up, and none of them can recover the UID alone. *Proposed*.

**L4. What hung on the old keys is reattached or suspended.** After recovery, the old keys are revoked, and history and standing reattach. Mandates the old keys granted are suspended until the member confirms them again. *Proposed*.

**L5. A member can freeze their identity.** A member who suspects a compromise can freeze their UID from any of their devices or through human certification. While it is frozen, nothing new is signed in their name. Acts signed between the compromise and the freeze can be contested, and a contested act goes to a [member council](https://advices.drayker.org). *Proposed*.

**L6. Inactivity costs nothing.** A member who holds a UID and does not use the network stays a member, inactive: their state is kept, and there is no penalty. *Stated* ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)).

**L7. A contested identity goes to people, not to a rule.** When two people claim one UID, or one person is found holding two, the case goes to a member council. Neither UID is erased automatically, and the acts of the duplicate are reviewed one by one. *Proposed*.

**L8. Leaving depends only on the member, and takes their data with them.** Leaving depends only on the member (*stated*, [README](https://github.com/draykerdk/uid#personal-authority-and-review)). *Proposed* on top of it: on leaving, their biometric templates and personal data are deleted. Their anonymous entries in the veto chain stay, because by construction they carry nothing that leads to the person. An append-only record and the right to leave are then compatible.

**L9. A UID ends with the person.** When a member dies, their UID is closed. It is never inherited or transferred, and no one inherits their voice. *Proposed*. What happens to their records and their reward is open (section 9, question 6).

## 7. What a UID must never do

These follow from the requirements above, gathered so they can be checked in one place.

| never | from |
|---|---|
| cost money to create, or be bought, sold, rented or transferred | stated ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity): membership costs no money); H2, L9 |
| need anyone's approval to create | stated ([README](https://github.com/draykerdk/uid#the-person-and-their-cryptographic-identity)) |
| rest on a central biometric database or a cloud identity provider | B5, B7 ([GOVERNANCE §6](https://github.com/draykerdk/.github/blob/master/GOVERNANCE.md#6-transition-criteria-exit-from-the-founding-phase)) |
| store raw biometrics in a central database, or capture covertly without member transparency | B5, B6, B10 |
| accept generated media, or a naive single-factor liveness check alone, as proof that a person exists | B13 |
| exclude a person because of their body or their papers | B4, B9 |
| show the UID itself to a service or another member | P4 |
| let anyone other than the member link their identifiers, or unmask an anonymous act | P5 |
| reduce the person to a single score, or let one field's record give authority in another | H1 (stated) |
| make base representation, the veto or membership depend on a record or a credential | H5, L2 (stated) |
| let a flood of requests shut members out of the network | C7 |
| erase a person automatically, or replace a lost identity with a new one | L2, L3 |
| be held by an agent or a collective as if it were a person | B11, B12 (stated) |

## 8. How each requirement will be shown

The README lists the cases UID has to demonstrate, and GOVERNANCE makes personhood verification the first [transition criterion](https://github.com/draykerdk/.github/blob/master/GOVERNANCE.md#6-transition-criteria-exit-from-the-founding-phase). Each case below is one place where some of these requirements meet evidence.

| case | requirements it shows | evidence that would count |
|---|---|---|
| enrolment without a central database | B1, B2, B4, B5, B6, B7, B9 | a protocol and a threat model; a test in which a duplicate enrolment is caught while no party holds every template; the false-rejection rate measured, and the alternative path of B9 walked end to end |
| credential recovery | B3, L1, L3, L4 | a worked case from a lost device to the same UID, including an objection by an old key during the waiting period |
| bounded delegation and revocation | B12, C4 | a mandate issued, used, revoked and checked by another participant, with the revocation delivered late |
| selective disclosure and proof to outside services | C2, C3, C5 | a credential proven to a service that learns nothing else, and to one outside Drayker |
| resistance to correlation | P1, P4, P5, P6 | an attempt to link two identifiers of one member from what services and nodes see, metadata included, with the result published |
| one person counts once while anonymous | P2, P3 | the standing and nullifier of the [veto-chain entry](https://github.com/draykerdk/uid/blob/master/docs/veto-chain-entry.md), once a proof system is chosen |
| correction of a contextual record | H1, H3, H4 | a record contested, corrected beside the original, and proven elsewhere without linking |
| resistance to collusion among certifiers | B8, L7 | a simulated ring of certifiers certifying fake members: how many are needed, how it is detected, what it costs them |
| compromise and freeze | C1, C4, L5 | a stolen key used, the identity frozen, and the acts signed in between contested |
| leaving | L8 | a member leaves; their data is gone and their anonymous entries remain unlinkable |
| enrolment against generated people | B1, B13 | a red-team attempt to enrol generated people, and one person twice, with what each attempt cost and how many were caught |
| access under a flood | C7, H5 | the Living Cryptography admission model with quota tokens issued without linking them to members, and members' access measured under a botnet |
| lifetime of the cryptography | B6, C8 | every scheme UID uses listed with its post-quantum status, and the sealing of the veto chain moved to a hybrid scheme |

## 9. Open questions

1. **How uniqueness is checked (B7).** Candidates are multi-party computation over shares of templates held by independent nodes, in-person ceremonies in which people prove they are one by being present at the same time, or both. Each has a cost: computation and its own trust assumptions, or presence and travel.
2. **Which biometrics, and how often they fail.** Which modalities, which false-rejection rate is acceptable, and how the alternative path of B9 keeps its standing in practice.
3. **Certification at enrolment.** How many certifiers, how they are chosen, what they actually check, how much of their reputation is at stake (B8), how many enrolments each may vouch for (B13), and how people far from any certifier are reached.
4. **Coercion.** A member forced to unlock a device or sign under duress. Whether a duress signal can exist that the coercer cannot detect, and how acts signed under coercion are contested.
5. **Children and people under guardianship.** Whether a child has a UID, from what age, and who acts for them until then, without the guardian's identity standing in for theirs.
6. **Death.** What happens to the records, the reward and the mandates of a member who dies.
7. **Non-members.** Once only UID holders access the system, what someone who cannot or will not enrol can still do, read and receive.
8. **Rosters and trust anchors.** Who publishes the rosters of members with standing in each context, and how nodes learn the keys they trust. The [veto-chain specification](https://github.com/draykerdk/uid/blob/master/docs/veto-chain-entry.md) needs both and leaves them open.
9. **Lifetime of the cryptography (C8).** Which post-quantum schemes serve the anonymous parts, credentials, blind tokens and proofs of standing, which are still young, given that a biometric template protected today has to stay protected for the member's whole life.
10. **Quota tokens (C7).** How many attempts a quota holds per period, who issues the tokens, and how issuing them stays unlinkable when issuance itself has to check personhood.

## 10. What existing identity systems get wrong

Each of these solves part of the problem. What each gets wrong here explains a requirement above.

- **National biometric identity with a central database** (Aadhaar). It reaches very large numbers of people. But the biometrics sit in one central store; one number follows the person across services; and when fingerprints fail, as they do for manual workers and the elderly, people have been refused rations and services. Against B5, B6, B7, B9 and P1.
- **State public-key smart cards** (the Estonian ID card). Strong signatures and broad use. In 2017 a flaw in the key generation of one chip (ROCA) forced the suspension of hundreds of thousands of certificates at once. A UID that depends on one kind of device or one issuer fails all its members together. Against B3 and C6.
- **State digital-identity wallets** (the EU Digital Identity Wallet). A wallet on the person's device with selective disclosure, close to C2. The identity is anchored in a state's document, which excludes those without one, and some of the credential formats it uses are linkable across presentations unless issued in batches. Against B4 and P1.
- **Decentralised identifiers and verifiable credentials** (W3C). Good building blocks for C2 and P1. They do not establish uniqueness at all: anyone can create as many identifiers as they like. B1 needs something they do not give.
- **Iris-based proof of personhood with a token** (World ID). Uniqueness without a state document, which B4 asks for. It uses special hardware from one operator; it has paid people in its own token to have their irises scanned; and data-protection authorities in several countries have suspended or investigated it. Against B5 and C6, and against consent given freely: paying for a biometric turns consent into a sale.
- **Social and ceremony-based proof of personhood** (Proof of Humanity, BrightID, Idena, pseudonym parties). No biometric database. Proof of Humanity publishes a video and photo of each person. BrightID analyses a social graph that then has to be exposed to that analysis. Synchronous ceremonies exclude people by time zone and by ability. Rings of colluders can vouch for fake members. Pseudonym parties, which require physical presence at one time, are worth keeping as one candidate for B7. Against P2, B9 and B8.
- **Anonymous tokens** (Privacy Pass, IETF RFC 9576–9578). Tokens issued blind, so that spending one cannot be linked to obtaining it: a good building block for C7. They limit how many tokens a person holds only if issuing them is tied to personhood, which they leave to the issuer. Against B1, on their own.
- **Liveness checks against generated media.** Checks that a face moves, blinks or answers a prompt were built against photographs and masks. Generated video that responds in real time, injected in place of the camera, defeats many of them. Against B13 when used alone.
- **Webs of trust** (PGP). No central authority. The key is the identity, so losing the key loses the identity, and the signature graph is public. Against B3 and P1.
- **Accounts at large platforms used as login.** Convenient. One provider can lock a person out of everything they reach through it, and it sees where they go. Against B3, C6 and P1.
- **The Sybil result** (Douceur, 2002). Without some logically central authority, a peer-to-peer system cannot stop one party from presenting many identities, except under assumptions that rarely hold. UID will therefore rely on someone for uniqueness: certifiers, nodes holding shares, or the people present at a ceremony. The requirements ask that it says whom (B7, B8) and how they are checked (section 8).

## 11. Objections

**"Biometrics are too dangerous to use at all."** A biometric cannot be changed after it leaks, and it can be demanded by force. This document does not dismiss that: it treats B6, B7 and B9 as conditions on the biometric factor. If no mechanism can meet them, that is a finding to bring back to the architecture, not a reason to weaken them.

**"Continuous verification is surveillance."** It would be, if it were covert or controlled by an external operator. B10 ties continuous verification to member-authorized liveness checks and optional contextual signals (from the member's devices, stations or integrated services), transparent to the member and governed by the personal Dk's rule that nothing leaves beyond what the person authorizes.

**"Anonymity shields abuse."** An anonymous act still proves standing and counts once (P3). A veto must carry its grounds, and triage examines them. What anonymity removes is the power of anyone to unmask a member, and that power is the abuse this design rules out (P5).

**"Staking certifiers' reputation will make people afraid to certify newcomers."** Only proven fraud or collusion costs a certifier, never an honest error (B8). Whether that line can be drawn in practice is open question 3.

**"One person, one UID cannot be enforced."** Not perfectly (section 10, the Sybil result). The aim stated in the README is that fabricating or duplicating members becomes close to impossible. The requirements ask what that costs an attacker and how a duplicate is handled when found (L7).

**"A UID required for access shuts people out."** Creating one costs nothing and needs no approval, and B4 and B9 remove the usual causes of exclusion. What remains is open question 7.

## Sources

- [UID README](https://github.com/draykerdk/uid#readme): the three responsibilities, personal authority, contributions in context, the veto chain and what needs to be demonstrated.
- [UID component contract](https://github.com/draykerdk/uid/blob/master/.drayker/component.yml): scope, non-scope and risks.
- [GOVERNANCE §6](https://github.com/draykerdk/.github/blob/master/GOVERNANCE.md#6-transition-criteria-exit-from-the-founding-phase): personhood verification as the first transition criterion.
- [Dk Personal](https://github.com/draykerdk/dk-personal#readme) and [Living Cryptography](https://github.com/draykerdk/living-cryptography#readme): the agent bound to UID, continuous verification, and the return of failed requests to their identity.
- [One entry of the veto chain](https://github.com/draykerdk/uid/blob/master/docs/veto-chain-entry.md): standing without identity, nullifiers and one-time keys, and its move to post-quantum sealing.
- [uPOW specification](https://github.com/draykerdk/living-cryptography/blob/master/docs/upow.md) and [threat model of re-encryption](https://github.com/draykerdk/living-cryptography/blob/master/docs/threat-model-re-encryption.md), Living Cryptography: access priced under load, and the adversaries C7 and C8 answer.
