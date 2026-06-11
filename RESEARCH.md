# planetar-market — Market & Competitive Research

**Date:** 2026-05-31
**Scope:** A general-purpose data marketplace where anyone publishes a dataset or live stream, sets a price, and buyers — eventually their AI agents — buy it. Agent-payable (x402 / AP2 / MCP-ready) but humans transact first. Built on the planetar rails (provenance-native bus + canonical registry + entity-graph Object API). Maritime/geo-intel is the *seed* vertical, not the focus.

**Method:** Deep-research fan-out — 5 search angles, 24 sources fetched, 116 candidate claims extracted, top 25 adversarially fact-checked (3-vote, ≥2/3 needed to kill). **25/25 confirmed, 0 killed.**

---

## Bottom line (the wedge)

> A provenance-native, agent-ready, general-purpose data marketplace **can** win — but the wedge is **provenance + machine-readable rights ("every dataset ships with verifiable source and a readable license")**, *not* agent-payment volume. Agent purchasing is real infrastructure but a near-zero market in 2026. Lead with **verifiable rights**, seed liquidity in **one high-trust vertical** you already supply, and make agent-payments a thin, standards-based layer you grow into.

Two facts anchor this:

1. **The pain is real and unmet.** A peer-reviewed audit (Data Provenance Initiative, *Nature Machine Intelligence*) of 1,800+ datasets found **license omission >70% and miscategorization >50%** on widely-used dataset-hosting sites — a concrete legal/ethical risk for any AI buyer. No major marketplace *guarantees* verifiable provenance + machine-readable rights as a first-class feature.
2. **The agent-payment market doesn't exist yet.** As of March 2026, Coinbase's x402 processed only **~$28K/day** across ~131K txns (~$0.20 avg), and on-chain analysis found **~50% was wash/self-dealing traffic**. Analysts: "the narrative is growing faster than the usage that would justify it." So *design for agents, monetize humans.*

---

## Key findings (all confirmed, high confidence unless noted)

### 1. Agent-payment rails are real and converging — design TO them, don't bet ON them
- **x402** (Coinbase, launched **2025-05-06**) revives HTTP 402: server returns `402` + price → client retries with a signed `X-PAYMENT` USDC payload → facilitator settles on-chain → server returns data + `X-PAYMENT-RESPONSE`.
- **AP2** (Google, **2025-09-16**, 60+ orgs) adds cryptographically-signed **Intent/Cart mandates** forming a non-repudiable audit trail; **extends MCP and A2A** rather than competing. An **A2A×x402 extension** (Coinbase / Ethereum Foundation / MetaMask) means *one* standards-based design satisfies both stacks.
- Mental model: **MCP = agent↔data, A2A = agent↔agent, AP2 = payments** — composable.
- *Implication:* minimum agent-ready design = per-resource **HTTP 402 metered endpoints** + USDC/x402 settlement via a hosted facilitator + the **WAL as the natural substrate for AP2-style non-repudiable mandates.*
  Sources: Coinbase x402 docs, CDP docs, Google Cloud AP2 announcement, ap2-protocol.net.

### 2. Demand for autonomous purchasing has NOT materialized (early 2026)
- ~$28K/day, ~50% gamified; a Feb-2026 spike (3.8M txns / $2M) was largely infrastructure testing. Real commercial volume materially below $28K/day.
- *Implication:* humans-transact-first is the **only** near-term revenue path. Expose metered endpoints and accept x402, but **don't over-invest in agent identity/mandate tooling before demand exists.**
  Sources: CoinDesk (2026-03-11), Phemex, MEXC (reporting Artemis on-chain data).

### 3. General data marketplaces die of two-sided cold-start — the #1 venture-killer
- **Arrow's Information Paradox** (peer-reviewed, *BISE* 2025): a buyer can't assess a dataset's value until it's disclosed — after which the seller has nothing left to sell. This structurally suppresses demand and transaction volume.
- **Proof:** Microsoft retired **Azure DataMarket** (launched Oct 2010), cancelling all orders 2017-03-31, citing **no sustained customer interest.**
- *Implication:* the wedge **cannot be breadth/discovery alone.** Attack the paradox with **provenance + machine-readable rights + samples/quality signals** so buyers assess value *pre-purchase*, and **seed liquidity in ONE vertical where the founder already has supply.** Maritime/geo-intel (AIS/SAR/EO/acoustic) is defensible as a seed *because the planetar rails already ingest it* — not because it's the long-term focus.
  Sources: SpringerLink BISE 2025, adtmag, rcpmag.

### 4. Provenance + machine-readable licensing is a REAL, currently-unmet differentiator (potential moat)
- The 70%/50% licensing-gap finding (above) makes provenance **risk-mitigation, not a compliance nicety.**
- A commercial provenance market is *forming*: ProvenanceAI ("the Notary for AI training data") sells C2PA-compatible manifests + EU-AI-Act-aligned audit reports, $0–149/mo dev → $30K/yr production. *(vendor-self-reported; treat as "a market is forming," not "it's large" — claim was 2-1.)*
- *Implication:* planetar per-message provenance (`source`, `correlation_id`, `causation_id`, append-only WAL w/ CRC32) + the Object API that serves data *with* provenance are a **structural match.** A provenance-native bus **can** be a moat **IF** provenance is *verifiable* (cryptographic / C2PA, tied to the WAL) **and** rights are *machine-readable* — every record arrives with auditable source + readable license, which incumbents bolt on and rarely guarantee.
  Sources: arXiv 2310.16787, Nature Machine Intelligence (s42256-024-00878-8), provenanceai.network.

### 5. Build the rights layer on **W3C ODRL** (don't invent a schema)
- ODRL is a full **W3C Recommendation** (2018-02-15): Policy / Permission / Prohibition / Duty / Asset / Party / Action / Constraint — a direct map to dataset rights.
- Machine-readable policies link to content so consumers retrieve terms automatically — **a precondition for agents to check licensing before buying.** 2025 work (AgentODRL, ODRE) treats ODRL as the live foundation for agent-driven licensing.
- **Caveat:** ODRL *expresses* but does **not enforce** rights — enforcement must live at your **metering / Object-API layer.**
- *Implication:* attach an **ODRL policy to every listing**, served via the Object API → agent-ready *and* legally differentiated, with zero proprietary lock-in.
  Sources: W3C ODRL model, W3C ODRL vocab, W3C 2025 blog.

### 6. Pricing/delivery: usage-metered is proven (and agent-native) — not one-time download
- **Snowflake Marketplace** validates: usage-based (per-query / per-month-when-used), custom event billing (per rows/bytes, monthly active rows, unique users), and recurring/non-recurring subscriptions (1 month → multi-year).
- This **converges with x402's** per-call micropayment model.
- *Implication:* the planetar **Object API metering points are the right primitive.** Lead with **subscription + per-query** for humans (Snowflake-validated demand); expose the **same metered endpoints** for x402 per-call micropayments. One metering layer, two audiences, no overbuild.
  Sources: Snowflake monetization blog + provider-listings pricing docs, Coinbase x402.

### 7. Web3 marketplaces = borrow the access primitive, skip the token (medium confidence)
- **Ocean Protocol** (2017) monetizes data as an asset; access via ERC-20 **datatokens** (send 1.0 datatoken → get access). Clean primitive, but a native-token economy adds friction/speculation for mainstream/enterprise buyers.
- *Implication:* adopt **"access = a verifiable right granted on payment,"** settle in **stablecoins via x402/AP2**, encode the right in **ODRL** — capture the access-control benefit without forcing buyers into a token.
- *Confidence medium:* no verified traction/volume data for Streamr, Space and Time, Masa, Vana, Grass.
  Sources: Gemini Cryptopedia, Ocean Protocol datatokens docs.

---

## How this maps onto the planetar rails

| Marketplace need | Existing asset | Gap to build |
|---|---|---|
| Verifiable provenance per record | zmesg envelope: `source`/`correlation_id`/`causation_id`; append-only WAL + CRC32 | Cryptographic signing / C2PA-compatible manifest tied to the WAL |
| Machine-readable rights | Registry already supports namespaced 3rd-party fields (`acme:hull_temp_c`) | Attach an **ODRL policy** per listing |
| Metering & delivery | Object API (REST + WS live feed) serves data *with* provenance | Per-query/per-stream metering + HTTP 402 on the same endpoints |
| Non-repudiable purchase record | Append-only WAL | Map AP2 Intent/Cart mandates onto WAL entries |
| Seed supply (cold-start) | Live AIS / SAR / EO / acoustic ingest | A buyer base for that vertical (see open Q4) |

The non-obvious strength: **provenance is native at the envelope level and third-party schema extension is already solved.** Those are exactly what a *trustworthy, agent-buyable* market needs and what competitors retrofit. The research supports this being a **real moat — conditional on making provenance cryptographically verifiable and rights machine-readable (ODRL).**

---

## Concrete recommendations

1. **Position** as *"the data marketplace where every dataset ships with verifiable provenance and a machine-readable license"* — sell **trust/auditability**, not breadth.
2. **First vertical:** maritime/geo-intel — the only place you already have supply (kills cold-start). Validate willingness-to-pay there *as the moat's first proof point* before going horizontal.
3. **Pricing:** subscription + per-query for humans now; same metered endpoints ready for x402 per-call later.
4. **Minimum agent-ready design (don't overbuild):** HTTP 402 metered endpoints + ODRL policy per listing + USDC/x402 settlement via hosted facilitator + WAL-as-mandate-ledger. **Skip** bespoke agent identity/mandate tooling until demand appears.
5. **Rights layer:** W3C ODRL, served via Object API. Enforce at the metering layer.

---

## Caveats & coverage gaps (read before acting)

- **Time-sensitivity:** agent-commerce metrics move fast. The x402 figures are scoped to **March 2026** (~2–3 months stale) — but the "demand lags hype" conclusion is robust across multiple analysts.
- **Source quality:** payment-protocol + ODRL claims rest on **primary** sources (Coinbase/Google docs, W3C Recs) → high confidence. "Demand is weak" rests on **secondary** reporting of primary on-chain data → well-corroborated. ProvenanceAI traction is **vendor self-reported.**
- **Thin coverage (NOT verified here):** AWS Data Exchange, Databricks, BigQuery Analytics Hub, Dawex, Datarade, Narrative.io, Nasdaq Data Link, Streamr, Space and Time, Masa, Vana, Grass; **no TAM/market-size figures**; **no verified legal/regulatory specifics** (GDPR/CCPA/PIPEDA, data-sovereignty, liability-for-resold-data, consent under agent-autonomous purchasing). **Legal/regulatory and competitor-traction are the weakest-covered areas** and need a dedicated follow-up.
- The "provenance-native = moat" conclusion is an **analytic synthesis** of verified facts (licensing gap + provenance standards + planetar substrate), not a single cited claim.

---

## Open questions (decision-critical, unresolved)

1. **Willingness-to-pay:** Is verifiable-provenance/licensed data a *premium people pay for*, or a nice-to-have that loses to free/cheap unlicensed data?
2. **Regulatory blocker:** How do GDPR/CCPA/PIPEDA + EU AI Act + data-sovereignty + resale-liability constrain a general resale marketplace — and does agent-autonomous purchasing break existing consent/authorization frameworks? *(No verified claim touched this — decision-critical.)*
3. **Competitor first-class provenance:** Do AWS Data Exchange / Databricks / BigQuery / Datarade / Nasdaq Data Link *already* offer guaranteed verifiable provenance + machine-readable rights? (If yes, the moat shrinks.)
4. **Seed-vertical buyers:** For maritime/geo-intel, is there a paying base (defense, insurance, maritime logistics, dark-vessel/sanctions compliance) large enough to bootstrap liquidity — and is provenance/auditability *more* valuable there than elsewhere (i.e., is the seed vertical also the best moat proof point)?

---

## Source list (24 fetched; key cited)
Primary: coinbase.com/x402, docs.cdp.coinbase.com/x402, cloud.google.com AP2, ap2-protocol.net, w3.org/TR/odrl-model, w3.org/TR/odrl-vocab, arxiv.org/abs/2310.16787, nature.com/s42256-024-00878-8, link.springer.com BISE 2025, snowflake.com monetization, docs.oceanprotocol.com datatokens, provenanceai.network.
Secondary/blog: coindesk.com (2026-03-11), phemex, mexc, adtmag, rcpmag, gemini cryptopedia, crossmint, harbrdata, datazn.ai, nevermined.ai, aws industries x402 blog, battlefin, c2paviewer, atlan, datainnovation.org, lexology, forcepoint, precedenceresearch.
