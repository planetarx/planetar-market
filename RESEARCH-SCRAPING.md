# planetar-market — Scraping / IP-in-Data Exposure (and Publisher-Eligibility Framework)

**Date:** 2026-05-31
**Question:** If a third-party publisher lists data they **scraped** or **don't own**, and planetar-market merely **indexes/links** to it, what's the operator's exposure — and what publisher gating shrinks it?
**Method:** Deep-research, 5 angles, 24 sources, 104 claims, top 25 fact-checked → **22 confirmed, 3 killed.** *(Not legal advice.)*

---

## Verdict

**Index-not-host is strongly validated on copyright and open-license grounds.** The real residual risk is **not copyright — it's contract + upstream-rights**: (1) contributory liability *after* you know of specific infringement, (2) a publisher relicensing data they never had rights to, and (3) breach of a commercial feed's ToS. All three are **cured by a publisher-eligibility / rights-attestation framework + notice-and-takedown** — none is a blocker. **The dominant caveat is jurisdiction: the strongest shields are US doctrines, persuasive-but-not-binding in Canada.**

---

## What linking PROTECTS against (confirmed, high confidence)

### 1. Copyright doesn't protect the data itself — *Feist*
*Feist v. Rural Telephone*, 499 U.S. 340 (1991, unanimous SCOTUS): "No one may claim originality as to facts"; "sweat of the brow" rejected; factual compilations get only **"thin"** copyright in original *selection/arrangement*; "a subsequent compiler remains free to use the facts… so long as [it] does not feature the same selection and arrangement." → **Indexing third-party factual data carries little US copyright risk at the data layer.** ⚠️ US-specific; the US has **no** sui generis database right (the EU does — see open risks).

### 2. Linking ≠ direct infringement — the *Perfect 10* "server test"
*Perfect 10 v. Amazon*, 508 F.3d 1146 (9th Cir. 2007): a service that links to / in-line-links content **stored on third-party servers** does **not** directly infringe the display right — "Because Google's computers do not store the… images, Google does not have a copy." Facilitating access "raises only contributory liability issues… and does not constitute direct infringement." ⚠️ 9th Cir. doctrine; **live circuit split** (S.D.N.Y. rejects it for visible *embedding* — Goldman v. Breitbart) — but plain **out-linking** (not embedding) sits in the settled-safe zone everywhere examined. US law; persuasive-not-binding in Canada.

### 3. Open-license duties are triggered by *hosting/Sharing*, not linking
CC BY 4.0 §3(a): attribution duties attach **"If You Share"** — and "Share" (§1.9) means doing something that **requires copyright permission** (reproduce/distribute/communicate). Plain linking doesn't. ODbL: a **"Collective Database"** (independent DBs assembled unmodified) is **not** a Derivative Database; share-alike attaches only to a "Derivative Database that You Publicly Use." → **A pure, non-hosting index largely escapes CC/ODbL attribution + share-alike obligations.** ⚠️ Two traps: (a) if you ever **host/cache/serve** copies you "Share" → duties attach; (b) **enrichment / spatial joins / dedup converts output to a Derivative Database** → ODbL share-alike triggers on *you*. Keep the index a pure link layer (Mode A in `DESIGN.md`).

---

## What linking does NOT protect against (the real residual risk)

### 4. Contributory (secondary) liability survives — but only after knowledge
*Perfect 10* also held a pure indexer **can** "materially contribute" to infringement ("Google substantially assists… a worldwide audience… to access infringing materials"). But the test is **conjunctive**: **actual knowledge of *specific* infringing material + ability to take *simple measures* + failure to act.** → **This is the operator's principal copyright exposure for indexing scraped data — and it's exactly what rights-attestation gating + responsive notice-and-takedown negate** (no knowledge / no failure-to-act → no liability). ⚠️ A looser "knowledge-plus-inaction standard for linkers" phrasing was **killed (1-2)** as over-broad — the precise conjunctive test is what stands.

### 5. An invalid license conveys NOTHING — the upstream-rights hole
CC/ODbL are **"operative only where the licensor actually holds copyright, sui generis, or related rights."** CC BY 4.0 §1(b): the grant is **"limited to… rights that the Licensor has authority to license."** → **A publisher slapping CC/ODbL on scraped/unowned data conveys no downstream rights — the license badge is NOT self-validating provenance, and your upstream-rights risk is un-cured by it.** This is *the* reason per-listing rights attestation + indemnity is mandatory, not optional.

### 6. Commercial satellite AIS is contract-restricted (breach + tortious-interference theory)
The restriction on commercial satellite AIS (Spire / MarineTraffic / ORBCOMM-type) is **contractual (ToS), not copyright.** A publisher reselling it **breaches contract**; an indexer risks **tortious-interference / inducement** exposure — a *contract-tort* theory, not infringement. → **Prohibit resale of restricted commercial feeds at the eligibility gate.**

---

## Seed-vertical rights (what's actually publishable)

| Source | Status | Condition |
|---|---|---|
| **NOAA / MarineCadastre land-based AIS** (USCG NAIS) | ✅ US public domain, "free for public use" | ⚠️ FAQ warns **"Foreign copyrights may apply"** — *directly material to a Canada-operated marketplace*; subject to NAVCEN T&Cs. (The claim that it's "free including commercial redistribution" was **killed 0-3** as overstated.) |
| **Copernicus Sentinel-1 SAR / Sentinel EO** | ✅ Free, full, open — reproduction, distribution, communication, adaptation; **resale permitted** | **Mandatory attribution**: "Copernicus Sentinel data [Year]" / "Contains modified Copernicus Sentinel data [Year]"; "in so far as it is lawful" + third-party-rights carve-out; a *portal's* ToS (not the data licence) may forbid bulk re-serving |
| **Commercial satellite AIS** (Spire/MarineTraffic/ORBCOMM) | ❌ **Not** freely resellable | Contract-restricted; even federal purchasers barred from redistribution |
| **EO webcam imagery** | ⚠️ Not cleared | Camera-feed rights not developed in this pass — treat as open |

**Net:** NOAA land-AIS (with the foreign-copyright caveat) and Copernicus Sentinel-1 (with attribution) are safe, redistributable seed listings. Commercial satellite AIS is **off-limits** for resale.

---

## ⚠️ KILLED claims — do not use
1. ❌ Flat "knowledge-plus-inaction standard for linkers" (1-2) — the real test is the **conjunctive** material-contribution + *specific* knowledge + simple-measures test.
2. ❌ "ODbL 'Convey' excludes network interaction, so linking never triggers obligations" (0-3) — don't rely on a Convey carve-out; rely on the **Collective-Database / Share-not-link** analysis instead.
3. ❌ "NOAA AIS is free including commercial redistribution" (0-3) — safe assertion is "free for public use," subject to NAVCEN T&Cs + foreign-copyright caveat.

---

## Open risks (NOT cleared — get counsel)
- **CANADIAN LAW** (where Zax operates): the *Feist* + server-test shields are **US** doctrines. Canadian analogues are likely *favorable* but unverified — **CCH Canadian v. Law Society** (originality) and **Crookes v. Newton** 2011 SCC (hyperlinking ≠ publication). Canada also has **no** sui generis DB right (helpful). **This needs a Canadian-law opinion.**
- **EU sui generis database right** (Dir. 96/9/EC; CJEU *CV-Online Latvia*): could create **extraction** liability for indexing EU-origin third-party databases (e.g., EU AIS aggregators). Pure linking (vs. extraction into a new DB) likely avoids it — unverified.
- **Hot-news misappropriation** (NBA v. Motorola; Barclays v. Theflyonthewall) — not reached; a live theory for indexing *fresh/time-sensitive* data.
- **Scraping endgame** — hiQ v. LinkedIn (final), Meta v. Bright Data (2024), X Corp v. Bright Data (2024-25): the CFAA-vs-breach-of-ToS outcome was **not** reached by a verified claim. Treat as open. (Trend in commentary: scraping *public* data tends to survive CFAA but can lose on **breach-of-ToS/contract** — which is exactly why we push that risk onto publishers.)
- **Tortious interference / inducement / unjust enrichment / browsewrap-vs-clickwrap** enforceability — thinly evidenced; the *Perfect 10* copyright analog is the closest verified anchor.

---

## Publisher-Eligibility / Rights-Attestation Framework (the deliverable)

Designed to **negate the contributory-liability knowledge prong** and **shift upstream-rights + ToS-breach risk to publishers.** Feeds directly into `DESIGN.md` §7.

1. **Per-listing rights attestation (signed).** Publisher warrants it **owns or is licensed** to the data *including the right to sublicense under the listing's ODRL terms*, and that the data was **not obtained in breach of any source's ToS.** Store the signed attestation **as part of the provenance manifest** (one artifact, two jobs).
2. **License declaration → auto-mapped to ODRL.** Publisher declares the license (CC-BY / CC-BY-SA / ODbL / Copernicus / public-domain / proprietary); the system maps attribution + share-alike duties into the ODRL policy and **surfaces them to buyers** so the *retrieving agent* complies (the duty flows to the retriever, not the index). **But a license badge is never treated as self-validating** (finding #5) — attestation + provenance still required.
3. **Prohibited-source rules.** No resale of contract-restricted commercial feeds (commercial satellite AIS: Spire/MarineTraffic/ORBCOMM); no data scraped in breach of a source ToS; explicit deny-list + attestation checkbox.
4. **Indemnity.** Publisher indemnifies the operator for upstream-rights / ToS-breach / IP claims arising from their listing.
5. **Registered DMCA agent + notice-and-takedown** with expeditious removal — directly defeats the "actual knowledge + failure to act" prong; also satisfies the §512(d) / DSA duties from `RESEARCH-LEGAL.md`.
6. **Stay a pure link layer (Mode A).** Never host/cache/serve copies (avoids "Share" duties); never enrich/join across datasets at the index layer (avoids creating an ODbL Derivative Database that would pull share-alike onto *you*).
7. **Attribution propagation.** For CC/Copernicus listings, carry the required attribution string in the listing + grant so the consumer's agent renders it.
8. **Jurisdiction guardrail.** Get a **Canadian-law** opinion before opening the third-party side; flag EU-origin database listings for sui-generis review.
