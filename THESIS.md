# planetar-market — Venture Thesis

*One page. 2026-05-31. Backed by `RESEARCH.md` + `RESEARCH-LEGAL.md` (fact-checked deep research).*

---

## The one-liner

**The data marketplace where every listing ships with verifiable provenance and a machine-readable license — and any AI agent can read the terms, pay, and pull it.** We index; we don't host. Snow Crash's CIC, built on rails that already exist.

## The problem

AI systems run on data they often have **no clean right to use**. A peer-reviewed audit (*Nature Machine Intelligence*) of 1,800+ datasets found **license omission >70% and miscategorization >50%** on the major hosting sites. As the EU AI Act's training-data transparency duties land, "where did this data come from and may I use it?" turns from a nuisance into a **compliance and liability problem** for every AI buyer. No marketplace answers it as a first-class feature.

## The wedge

Not agent payments — that market doesn't exist yet (x402 ≈ **$28K/day, ~50% wash-traded**, March 2026). The wedge is **trust**: verifiable provenance + machine-readable rights (W3C **ODRL**). We're the marketplace where data arrives **with auditable source and a readable license**, so a human *or an agent* can decide — before paying — whether they're allowed to use it.

## Why now

- **Standards converged.** ODRL is a W3C Recommendation already adopted by JPEG Trust, IDSA, Gaia-X, EUIPO. x402 + Google AP2 (which extends MCP/A2A) give one standards-based way to make data agent-payable. We build *to* these, cheaply.
- **The pain is acute and rising** (the licensing gap above + EU AI Act).
- **Agents are coming as buyers** — we're ready for them without betting the company on their arrival.

## The unfair advantage (the rails)

A working, provenance-native substrate **already exists** — most ventures would spend a year building it:
- **Per-message provenance** (`source` / `correlation_id` / `causation_id`) on a typed bus with an **append-only WAL** → verifiable lineage and a natural ledger for AP2 mandates.
- **A registry** that already supports third-party schema extension → publishers extend the model without forking it.
- **An entity-graph Object API** (REST + live WebSocket) with metering points → catalog, delivery, and per-access billing.
- **Live seed-vertical data** (AIS/SAR/EO/acoustic) → we are seller-zero; liquidity day one.

## What's genuinely novel (verified white-space)

Incumbents (Snowflake, BigQuery Analytics Hub) have per-query metering and free+paid — *table stakes*. **None verified to date** offers, as first-class features:
1. **Verifiable / cryptographic provenance** (theirs is non-cryptographic lineage metadata),
2. **Machine-readable ODRL rights**,
3. **Usage-enforcement audit**,
4. **Real-time per-access contributor payout** (they pay per billing period; the **gargoyle/CIC per-access model is novel**),
5. **Agent-retrievable (x402 / MCP) access.**

## Business model

- **Take rate** on paid transactions; **free listings** drive discovery and traffic.
- **Per-access micropayments** to contributors (the CIC heartbeat) — settled through a **registered payment processor / MSB** so we never custody funds.
- **Hybrid supply:** Zax sells its own data products *and* runs the third-party marketplace.
- **Seed vertical:** maritime/geo-intel (defense, insurance, sanctions/dark-vessel compliance) — high-trust buyers for whom provenance/auditability is worth a premium. Prove the moat here, then go horizontal.

## Go-to-market

Seed liquidity in maritime with our own listings (kills two-sided cold-start — the #1 killer; cf. Microsoft's Azure DataMarket, retired 2017). Land 3–5 provenance-sensitive buyers. Use them as the proof point that **verifiable rights command a premium**, then open the third-party side and adjacent verticals.

## Compliance posture (designed in, not bolted on)

"Index, not host" isn't just architecture — it's the **legal spine**: it keeps us in the lighter intermediary tier (DMCA §512(d) / DSA) and out of Canada's raw-satellite-data regime (RSSSA). We **register a DMCA agent + run takedown**, **segregate first-party vs intermediary roles**, **route money through a registered MSB** (FINTRAC), and **scope-check the third-party personal-data side** against California's data-broker law before opening it. *Full register in `RESEARCH-LEGAL.md`.*

## The risks (named honestly)

1. **Willingness-to-pay** for licensed/provenanced data is unproven — could lose to "free + risk it." *The seed-vertical pilot exists to falsify this first.*
2. **Two-sided cold-start** — mitigated by being seller-zero in maritime.
3. **Scraping / IP-in-data** when third parties publish data they don't own — now *quantified* (`RESEARCH-SCRAPING.md`): index-not-host is strongly validated on copyright grounds (Feist + the *Perfect 10* server test), so the residual risk is **contract/upstream-rights, not copyright** — curable by publisher rights-attestation + indemnity + notice-and-takedown. Open caveat: the strongest shields are *US* doctrines; a **Canadian-law opinion** (plus EU sui-generis-database-right review for EU-origin listings) is still required.
4. **Agent demand is years out** — we don't depend on it; it's upside.
5. **A fast incumbent** adds verifiable provenance + ODRL (watch **Dawex**, already on ODRL). *Our counter: the rails + per-access model + a head start in a trust-first vertical.*

## The ask / next 90 days

1. Get a **Canadian-law opinion** on the index-not-host posture (US shields are persuasive-only here) → finalize publisher-eligibility rules (framework drafted in `DESIGN.md` §7).
2. Ship P0–P2 (catalog + brokered-link delivery + first-party maritime listings) on the existing rails.
3. Stand up the registered-MSB settlement adapter.
4. Land 3–5 design-partner buyers in maritime; test the provenance-premium hypothesis.

> **Sell trust, not breadth. Seed one vertical. Be ready for agents; get paid by humans.**
