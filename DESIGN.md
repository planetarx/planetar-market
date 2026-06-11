# planetar-market — Architecture / Design

**Date:** 2026-05-31 · **Status:** draft v0.1 (pre-build)
**Companion docs:** `RESEARCH.md` (market/competitive), `RESEARCH-LEGAL.md` (risk register), `THESIS.md` (positioning).

> A general-purpose data marketplace where anyone publishes a dataset or live stream, sets a price (or free), and buyers — eventually their AI agents — retrieve it. The marketplace **indexes**; it does not host. Every listing ships with **verifiable provenance** and **machine-readable rights (ODRL)**. Built on the planetar rails. Maritime/geo-intel is the seed vertical, not the focus.

---

## 1. Design principles (these are load-bearing, not aspirational)

1. **Index, not host.** The marketplace stores *listings* (metadata + a link + an ODRL policy + a provenance manifest), **never the data bytes at rest.** This is both an architecture choice and a *legal* constraint — it keeps us in the DMCA §512(d) / DSA-lighter tier and out of Canada's RSSSA raw-satellite-data regime (see `RESEARCH-LEGAL.md`).
2. **Provenance-native.** Provenance is not metadata bolted on at listing time — it rides the existing zmesg envelope (`source`, `correlation_id`, `causation_id`) and the append-only WAL, and is surfaced as a *verifiable* manifest per listing.
3. **Rights are machine-readable.** Every listing carries a W3C **ODRL** policy. ODRL *expresses* rights; enforcement happens at the access/metering layer.
4. **Agent-ready, humans-first.** Build catalog + pricing + delivery so agents *can* buy (HTTP 402 / AP2 mandate chain), but the first real transactions are human-approved. Don't overbuild agent identity tooling before demand (x402 ≈ $28K/day, ~50% wash, Mar 2026).
5. **Don't custody money or bytes.** Settlement routes through a registered payment processor / principal MSB; delivery routes through (or past) the publisher. Both choices shrink our regulatory surface.
6. **Segregate roles.** Zax's *first-party seller* role and the *marketplace-intermediary* role are kept distinct in code, identity, and UI labeling — it matters for both the CA data-broker definition and DSA "authority or control."

---

## 2. The planetar rails (what already exists) and where market attaches

| Layer | Repo | What it gives the marketplace | Marketplace addition |
|---|---|---|---|
| Envelope | `~/github/sness23/zmesg` | Per-message provenance (`source`/`correlation_id`/`causation_id`), ns timestamps, UUIDv7, zero-copy | Provenance manifest derived from envelope chain |
| Bus | `planetar-broker` | SHM+TCP+UDP transport, **append-only WAL w/ CRC32**, topics (12001 pub / 12002 sub / 12003 udp) | WAL = the non-repudiable ledger for AP2 mandates + usage receipts |
| Registry | `planetar-registry` | Canonical types → JSON Schema / zmesg dict / TS / SQLite DDL; **namespaced 3rd-party fields** (`acme:…`) | New `market:*` types (Listing, AccessGrant, UsageReceipt) |
| Entity graph | `planetar-ontology` | **Object API**: `GET /schema`, `/objects/:type[/:id]` (with provenance), `/objects/:type/:id/links/:linkType`, `POST /actions/:actionType`, `WS /subscribe` | Catalog = `market:Listing` objects; purchase = an Action Type; metered delivery endpoint |
| Shell | `planetar-ui` | React Slack-style 4-pane UI + WS bridge | Buyer/seller marketplace surfaces |
| Ingest | `planetar-ais/-sat/-eo/-acoustic` | Live seed-vertical data already on the bus | First first-party listings |

**Key insight:** the marketplace is mostly a **new set of registry types + a few Object-API Action Types + an MCP catalog facade + a settlement adapter.** The hard substrate (typed provenance bus, WAL, entity graph, metered Object API) already exists.

---

## 3. Core data model (new `market:*` registry types)

### `market:Listing`
The unit of sale. Pure metadata — **never the data itself.**
```
id                UUIDv7
publisher_id      → market:Publisher (first-party Zax OR third-party)
title, description
schema_ref        → registry type the data conforms to (enables agent parsing)
kind              "dataset" | "stream"
access_mode       "brokered-link" | "metered-gateway"   (see §5; default brokered-link)
endpoint          publisher's delivery URL (NOT stored bytes) OR bus topic (for streams)
sample_ref        small free sample / schema preview  (attacks Arrow's paradox, §8)
pricing           market:Pricing  (free | per-access | subscription | per-query)
odrl_policy       embedded ODRL Policy  (§4)
provenance        market:ProvenanceManifest  (§4)
rights_attestation publisher's signed reps & warranties  (§7 — scraping/IP)
status            "draft" | "listed" | "suspended" | "taken-down"
```

### `market:AccessGrant`
Issued on purchase. A capability, not the data.
```
id, listing_id, buyer_id
grant_token       signed, scoped (count/time/rate limits from the ODRL constraints)
mandate_ref       → AP2 mandate (if agent-purchased)  (§6)
issued_ns, expires_ns
```

### `market:UsageReceipt`
One per access event — the gargoyle/CIC heartbeat. Written to the WAL.
```
id, grant_id, listing_id, ts_ns
units             (bytes / queries / stream-seconds)
amount            settlement amount
settlement_ref    → processor/MSB transaction
```

All three are registry types → they get JSON Schema + SQLite DDL + TS for free, and are served/queried through the existing Object API.

---

## 4. Provenance + rights (the moat, made concrete)

### Verifiable provenance manifest
- For a **stream**: the per-message `source`/`correlation_id`/`causation_id` already flow through the bus. The manifest is a signed summary (source identity, schema, ingest chain, WAL offset range) — a buyer/agent can verify the chain against the WAL's CRC32 entries.
- For a **dataset**: the publisher signs a manifest (source, method, timestamp, content hash). Make it **C2PA-compatible** so it interoperates with the emerging provenance ecosystem.
- **Verifiable** = signed + anchored to the append-only WAL. This is the difference between us and Snowflake's *non-cryptographic* lineage metadata (Horizon Catalog / ACCESS_HISTORY) — see `RESEARCH-LEGAL.md` §B.

### ODRL rights, enforced at the metering layer
- Each `market:Listing` embeds an ODRL `Policy` (Permission / Prohibition / Duty / Constraint / Party / Asset).
- Served via the Object API so an **agent can read terms before buying** (precondition for autonomous licensing).
- **Enforcement is NOT ODRL's job** — the access layer (§5) translates ODRL constraints (e.g. `count ≤ N`, `dateTime ≤ T`, `purpose ≠ training`) into the scope baked into the `grant_token`.

---

## 5. Delivery + metering — two modes, default to the lighter one

The tension: per-access billing requires the access to be *observable*, but "index-not-host" means we shouldn't touch the bytes. Two modes resolve it:

**Mode A — Brokered link (default; purest index-not-host).**
1. Buyer purchases → marketplace issues a scoped `grant_token`.
2. Buyer/agent calls the **publisher's** endpoint with the token.
3. Publisher endpoint (thin SDK we provide) validates the token, serves its own bytes, and POSTs a signed `market:UsageReceipt` back.
4. Marketplace settles. **We never see the bytes.** Maximal legal protection; requires publisher to run the SDK.

**Mode B — Metered gateway (opt-in convenience).**
1. Buyer/agent calls a marketplace gateway endpoint with the token.
2. Gateway **streams** publisher→buyer (transient pass-through, **nothing persisted**), counts units, writes the receipt.
3. Heavier posture (closer to caching/conduit than pure indexing — and the "mere-conduit" defense was *refuted* in `RESEARCH-LEGAL.md`, so treat Mode B as higher-risk and gate it behind stronger publisher attestations).

> Live streams (Mode A) map naturally onto bus topics: a grant = a metered subscription to `topic.<publisher>.<product>`; the broker already does fan-out, the WAL already records it.

---

## 6. Payments — humans first, agents ready, no custody

- **Now (humans):** card/processor checkout. Settlement and payouts flow through a **registered payment processor / principal MSB** — we act as agent/mandatary, so we don't take on FINTRAC MSB status ourselves (see `RESEARCH-LEGAL.md`). Per-access disbursement to contributors is *our* differentiator (incumbents pay per billing period).
- **Later (agents):** HTTP **402** on the access endpoint (x402): `402 + price → signed X-PAYMENT → settle → 200 + data`. Wrap purchases in an **AP2 mandate chain** — the user-signed Checkout Mandate is the non-repudiable dispute proof, stored in the **WAL**. One standards-based design covers both x402 and AP2/MCP/A2A.
- **Stablecoin/x402 path triggers VC reporting + travel rule** → keep it behind the registered-MSB settlement adapter from day one, even if dormant.
- **Liability:** AP2 gives the audit trail, **not** legal liability allocation — our **ToS** must allocate it (UETA/E-SIGN machine-contract validity is unsettled; don't rely on it).

---

## 7. Publisher onboarding + eligibility (rights attestation)

> Backed by `RESEARCH-SCRAPING.md`. **Key result:** index-not-host is strongly validated on *copyright* grounds (Feist + Perfect 10 server test + "Share-not-link" + ODbL Collective-Database safe harbor). The residual risk is **contract/upstream-rights, not copyright**, and is curable by the gating below. *(Not legal advice — get a Canadian-law opinion before opening the third-party side.)*

**What this framework is designed to do:** (a) negate the contributory-liability **knowledge prong** (the only live copyright exposure for a pure indexer — *actual knowledge of specific infringement + failure to take simple measures*), and (b) shift **upstream-rights + source-ToS-breach** risk onto publishers.

1. **Per-listing rights attestation (signed)** — publisher warrants it **owns or is licensed** to the data *including the right to sublicense under the listing's ODRL terms*, and that the data was **not obtained in breach of any source's ToS.** Stored **as part of the `ProvenanceManifest`** (one signed artifact, two jobs). *Rationale: a CC/ODbL license badge is NOT self-validating — an invalid relicense conveys no rights (CC §1(b): grant limited to rights "the Licensor has authority to license").*
2. **License declaration → auto-mapped to ODRL** — publisher declares CC-BY / CC-BY-SA / ODbL / Copernicus / public-domain / proprietary; system maps attribution + share-alike duties into the ODRL policy and **surfaces them to buyers** so the *retrieving agent* complies (the duty flows to the retriever, not the index).
3. **Prohibited-source rules** — explicit deny-list + attestation checkbox: **no resale of contract-restricted commercial feeds** (commercial satellite AIS — Spire / MarineTraffic / ORBCOMM); no data scraped in breach of a source ToS. (Reselling restricted feeds → breach-of-contract / tortious-interference theory, not copyright.)
4. **Indemnity** — publisher indemnifies the operator for upstream-rights / ToS-breach / IP claims from their listing.
5. **Registered DMCA agent + notice-and-takedown** with expeditious removal — defeats the "knowledge + failure-to-act" prong and satisfies the §512(d) / DSA duties from `RESEARCH-LEGAL.md`.
6. **No editorial curation** of third-party listings — preserves the intermediary posture / avoids DSA "authority or control."
7. **Stay a pure link layer (Mode A)** — never host/cache/serve copies (avoids triggering CC/ODbL "Share" duties); **never enrich/join across datasets at the index layer** (a spatial join/dedup creates an ODbL *Derivative Database* and pulls share-alike onto *us*).

**Seed-vertical eligibility (verified):** ✅ NOAA/MarineCadastre land-based AIS (US public domain — but carry the "foreign copyrights may apply" caveat, material to a Canadian operator) and ✅ Copernicus Sentinel-1 SAR (free/open/resalable **with mandatory attribution** "Copernicus Sentinel data [Year]"). ❌ Commercial satellite AIS is off-limits for resale. EO webcam imagery rights are uncleared — treat as open.

---

## 8. Solving the cold-start (Arrow's Information Paradox)

A buyer can't value data until they see it; once seen, there's nothing to sell. Mitigations baked into the model:
- **Free samples / schema previews** per listing (`sample_ref`).
- **Verifiable provenance + quality signals** so buyers assess value *pre-purchase* without full disclosure.
- **Seed liquidity in ONE vertical we already supply** — maritime/geo-intel via the existing ingest services. First-party listings prime the pump; we are buyer-zero and seller-zero.
- **Free tier coexists with paid** — free listings drive discovery/traffic; paid + per-access capture value.

---

## 9. Agent interface

- An **MCP server** fronts the catalog: `search_listings`, `get_listing`, `get_terms` (returns ODRL), `get_sample`, `purchase` (→ 402 / AP2). This makes the whole marketplace **agent-retrievable** — a confirmed white-space gap vs incumbents.
- Backed by the Object API: catalog search = `GET /objects/market:Listing?…`; purchase = `POST /actions/purchaseListing`; live delivery = `WS /subscribe` to the granted topic.

---

## 10. Build phasing (proposed)

| Phase | Deliverable | Mostly new vs reuse |
|---|---|---|
| **P0** | `market:*` registry types + ODRL embed + provenance manifest schema | New types on existing registry |
| **P1** | Catalog over Object API (list/search/get/sample) + minimal seller publish flow | Reuse Object API; new Action Types |
| **P2** | Brokered-link delivery (Mode A) + publisher SDK + UsageReceipt → WAL | New SDK; reuse WAL/broker |
| **P3** | Human checkout via registered processor/MSB + per-access payout | New settlement adapter |
| **P4** | MCP catalog facade + HTTP 402 + AP2 mandate chain (agents) | New facade; dormant until demand |
| **P5** | Publisher eligibility/attestation + DMCA agent + takedown | Policy + light tooling |

First-party maritime listings ship in P1–P2 (we already produce that data) — liquidity before opening the third-party side (which carries the data-broker + scraping exposure).

---

## 11. Open design questions
1. **Mode A vs B default per vertical** — how many publishers will run the SDK vs demand a gateway? (Affects legal posture.)
2. **Provenance verification UX** — what does an agent actually check, and how do we make verification cheap (one signature check vs full WAL replay)?
3. **Pricing discovery** — do we let publishers set arbitrary prices, or offer guided/marketplace-suggested pricing (Snowflake-style)?
4. **Where does identity resolution help?** The ontology's entity-resolution (dark-vessel re-ID) could power *cross-listing entity linking* ("all listings about vessel X") — a discovery differentiator. Worth a spike.
5. **First-party/third-party legal separation** — same entity with role separation, or a distinct legal entity for the intermediary? (Counsel question.)
