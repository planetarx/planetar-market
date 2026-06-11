# planetar-market — Legal/Regulatory Risk Register + Competitor White-Space

**Date:** 2026-05-31
**Scope:** Follow-up on the two thinnest areas from `RESEARCH.md`, run against the *specific* operating model: **index-not-host**, **free + paid**, **hybrid first-party + third-party**, **per-access (gargoyle/CIC) payouts**, **agent-retrievable**, operated from **Canada** (Zax Analytics).

**Method:** Deep-research, 6 angles, 30 sources, 138 claims, top 25 adversarially fact-checked → **23 confirmed, 2 killed.**

---

## Verdict

**No GO/NO-GO hard legal blocker emerged.** The index-not-host posture is *real in primary law* and materially reduces exposure — but two obligations are **MUST-DESIGN-FOR**, not optional, and one whole branch (scraping / IP-in-data) is **unverified and is the largest remaining legal gap.**

The "index, don't host" instinct is legally correct and worth protecting as a design principle.

---

## A. Legal/Regulatory Risk Register

### 🟢 The index-vs-host distinction is real and load-bearing (confirmed, primary law)
- **US DMCA §512** has *four* distinct safe harbors: (a) conduit, (b) caching, (c) **hosting**, (d) **information location tools** — "directory, index, reference, pointer, or hypertext link." Indexing/linking is a *statutorily separate, lower-exposure* category than hosting. §512(m): no duty to actively monitor.
- **EU DSA**: hosting (Art. 6) is the higher-exposure tier and attaches only if you *store* listings; Art. 8 bars any general monitoring duty.
- ⚠️ Distinction *exists*; it doesn't *automatically* qualify you. And §512(d) eligibility is **jeopardized by "financial benefit + right to control"** — directly relevant to a **paid** model. Editorial control over third-party listings can pull you into the DSA Art. 6 "authority or control" carve-out.
- Sources: copyright.gov/512, 17 U.S.C. §512 (Cornell), CRS IF11478, DSA Arts. 6 & 8.

**MUST-HAVE design (confirmed):** register a **designated DMCA agent**, run **notice-and-takedown** on the index, keep the third-party index a **neutral link/discovery layer** (no byte hosting, no editorial curation), and **segregate the first-party-seller role from the marketplace-intermediary role.** Search/linking providers carry agent + takedown duties a bare conduit doesn't — so you're not zero-obligation, but you're in the lighter tier.

### 🟡 California data-broker registration — MUST-DESIGN-FOR (third-party side only)
- Cal. Civ. Code §1798.99.80(c): a data broker "knowingly collects and sells… personal information of a consumer with whom the business does not have a direct relationship."
- This **bifurcates your hybrid model cleanly**: **Zax's own (first-party) data products are OUT of scope; the third-party marketplace brokering Californians' personal data CAN be IN scope.**
- If in scope: CPPA registration (**~$6,000/yr**, Jan 1–31 window) + from **Aug 1 2026**, the **DROP** mechanism — process deletion requests ≥ every 45 days, $200/request/day penalties.
- **Mitigation:** an index that *links to publishers' endpoints* and never "collects and sells" personal info may avoid the definition — but brokering personal-data *listings* doesn't get a free pass just because access is via link. (Vermont/Texas/Oregon parallels in scope but only CA verified.)
- Sources: cppa.ca.gov/data_brokers, Cal. Civ. Code §1798.99.80 / .86.

### 🟡 Canadian MSB / FINTRAC status — MUST-DESIGN-FOR (the per-access payment flow)
- FINTRAC: "remitting or transmitting funds… using an EFT network or any other method" = MSB. Post-Oct-1-2025 posture explicitly extends MSB status to **payment intermediaries** for goods/services.
- Routing per-access micropayments *between consumers and many contributors* can meet this → **KYC, compliance program, recordkeeping, STR + Large Virtual Currency Transaction Reports ($10k+) + EFT reports + the VC travel rule.** The **x402/stablecoin path specifically triggers virtual-currency reporting.**
- **Mitigation (structuring problem, not a blocker):** route settlement through a **registered payment processor / principal MSB** (act as their agent/mandatary), or **register as an MSB** yourself. Two narrow exceptions exist.
- Sources: fintrac-canafe.canada.ca MSB + LVCTR guidance.
- ⚠️ **KILLED claim — do NOT rely on:** "VC dealing triggers FINTRAC MSB with *no* minimum threshold" (refuted 1-2). The threshold/trigger detail is *not* settled — get counsel.

### 🟢 Export control concentrated on RAW satellite data = a HOST risk, not an INDEX risk
- Canada's **RSSSA** regulates operating a "remote sensing space system," defined to include facilities that *receive, store, process, or distribute* raw data, and restricts onward communication of raw data.
- So a **reseller of raw SAR/EO bytes** inherits licence-flowing constraints; a **link-only index** does not "operate" or "communicate" raw data. **Keep SAR/EO listings as links to publishers' endpoints; never take possession of or redistribute raw satellite bytes.**
- ⚠️ Evidence-thin: ITAR/EAR and the Canadian **Controlled Goods Program** were in scope but **not verified** — treat that branch as open.
- Source: RSSSA (laws-lois.justice.gc.ca/eng/acts/r-5.4).

### 🟢 Agent-autonomous purchasing has a concrete design answer in AP2 (but not a legal-liability one)
- AP2 anchors agent authority to a **cryptographically verifiable chain of user-signed mandates** (not the agent's own authority). "Open" mandates enable **human-not-present** purchasing within user-approved constraints. The user-signed **Checkout/Cart Mandate** is the non-repudiable proof an adjudicator uses in a dispute. Payment-agnostic (cards or stablecoins/x402).
- ⚠️ **Limit (the 2-1 claim):** AP2 supplies *evidence/audit trails* but **does NOT resolve who is legally liable** — its liability guidance is "not a binding contract"; each payment network sets its own rules.
- ⚠️ **Evidence-thin:** no primary **UETA/E-SIGN** authority on machine-formed-contract validity surfaced. Don't assert that as settled.
- Sources: ap2-protocol.org spec/FAQ, Google Cloud AP2 blog.

### 🟢 ODRL is the right rights layer (standards-validated)
- W3C ODRL (2018 Recommendation) is adopted across **JPEG Trust (ISO/IEC 21617), IDSA, DSSC, Gaia-X, EUIPO**. Your per-listing ODRL metadata is standards-aligned, not bespoke.
- ⚠️ ODRL **expresses** rights; it does **not enforce** them — enforcement must live at your metering/Object-API layer.
- Source: w3.org/blog/2025 ODRL-adoption + each body's docs.

---

## B. Competitor Provenance/Rights White-Space

### Table stakes (incumbents already have these — NOT your differentiator)
- **Snowflake Marketplace**: usage-based per-query / billable-event / monthly pricing, billed in arrears. **BigQuery Analytics Hub**: free public + paid commercial listings. So **per-query metering and free+paid coexistence are commodity.**

### Real differentiators (confirmed gaps)
1. **Per-access *real-time* contributor payout.** Incumbents pay providers **per invoice / billing period** (Snowflake: Stripe pays providers ~30 days after payment in full), **NOT** fired on each access event. The **gargoyle/CIC per-access disbursement is itself novel.**
2. **First-class verifiable/cryptographic provenance** — Snowflake has adjacent governance (Horizon Catalog metadata, tags, ACCESS_HISTORY lineage) but **nothing cryptographic/verifiable.**
3. **Machine-readable ODRL rights metadata** — absent.
4. **Usage-enforcement audit** — absent.
5. **Agent-retrievable (x402/MCP) access** — absent.

### White-space statement (calibrated)
> **"No incumbent VERIFIED to date offers first-class *verifiable provenance + machine-readable rights + agent-retrievable access*, combined with *real-time per-access contributor payout*, across *free + paid* listings."**
>
> *Confidence: medium.* Verified deep only for **Snowflake** (and partially BigQuery Analytics Hub). **AWS Data Exchange, Databricks, Datarade, Nasdaq Data Link, Dawex, Narrative.io were NOT verified** — so this is *supported, not proven universal.* (Note: **Dawex itself publishes on ODRL** — a signal a sophisticated incumbent is already moving toward machine-readable rights; verify how far.)

---

## ⚠️ Two KILLED claims — do not use
1. **DSA Art. 4 "mere conduit" as your lowest-exposure tier.** Refuted 0-3: a discovery/index that selects/links likely does **not** cleanly fit mere-conduit. Your realistic posture is the **§512(d) / DSA-hosting-or-info-location** tier with takedown duties — *not* zero-obligation conduit.
2. **FINTRAC MSB triggered by VC dealing with no minimum threshold.** Refuted 1-2 (see above).

---

## Evidence-thin branches (NOT settled — treat as open, get counsel)
- **Scraping / IP-in-data — the LARGEST gap.** hiQ v. LinkedIn final outcome, Bright Data v. Meta/X, EU **sui generis database right**, hot-news misappropriation, and publisher **ToS forbidding resale of indexed data** — *no verified claims.* If contributors index scraped/third-party data, this is your biggest unquantified risk.
- **GDPR / CCPA controller-vs-processor** when you only index; **Canada CPPA / Bill C-27 status** (volatile — re-check).
- **EU AI Act** training-data transparency / GPAI disclosure — could make verifiable provenance a *regulatory* feature you sell to AI buyers, not just a trust feature. Unverified.
- **Tax:** US 1099-K / marketplace-facilitator sales tax; Canada T4A / GST-HST on per-access disbursements. Unverified.
- **Open-data license propagation:** CC-BY / CC-BY-SA / ODbL attribution + share-alike flowing through an index. Unverified.

---

## Net design implications (what to bake in from day one)
1. **Protect the index-not-host posture** — links to publisher endpoints; never take custody of bytes (kills RSSSA, shrinks DMCA/DSA, weakens database-right exposure). This is now a *legal* design constraint, not just an architecture choice.
2. **Register a DMCA agent + notice-and-takedown** on the index; keep third-party listings neutral (no curation that = "control").
3. **Segregate roles**: first-party Zax seller ≠ marketplace intermediary (matters for both data-broker scope and DSA control).
4. **Don't custody money**: route per-access payouts through a **registered payment processor / MSB**, or plan to register with FINTRAC; the x402/stablecoin path triggers VC reporting + travel rule.
5. **Scope-check the third-party personal-data side** against the CA data-broker definition before launch (and the DROP duty if in scope).
6. **ODRL per listing**, enforced at the metering layer.
7. **AP2 mandate chain** for agent purchases — gives you the audit trail; pair with explicit ToS allocating liability (AP2 won't do that for you).
8. **Get a Canadian tech/privacy + a money-services lawyer** before the third-party side and the payment rail go live. None of the above is legal advice.
