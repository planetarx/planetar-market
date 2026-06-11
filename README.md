# planetar-market

A **provenance-native, index-not-host data marketplace**: anyone publishes a dataset or live stream, sets a price (or free), and buyers — eventually their AI agents — retrieve it. Every listing ships with a **verifiable provenance manifest** and a **machine-readable W3C ODRL license**. Built on the planetar rails; maritime/geo-intel is the seed vertical, not the focus.

**Strategy & research:** `THESIS.md` (one-pager), `RESEARCH.md` (market/competitive), `RESEARCH-LEGAL.md` (risk register), `RESEARCH-SCRAPING.md` (IP exposure + publisher-eligibility), `DESIGN.md` (architecture).

> Not legal advice. The design assumes a Canadian privacy/tech + money-services legal review before the third-party side and any payment rail go live.

---

## Status — P0 + P1 (catalog + publish)

Implemented:
- **P0** — `market:*` canonical types; the license→**ODRL** mapper; the **provenance manifest** with an embedded **rights attestation**; the **eligibility gate**.
- **P1** — SQLite catalog store; the **Object API** (list / search / get / sample); the **publish** + **notice-and-takedown** actions; verified-safe seed listings.

Not yet (P2+): delivery + per-access metering, `market:AccessGrant` / `market:UsageReceipt`, x402 / AP2 agent payments, the MCP catalog facade, cryptographic/WAL-anchored provenance.

Zero runtime dependencies. Runs `.ts` directly on Node ≥ 22.18 (type-stripping), mirroring `planetar-ontology`.

## Run

```bash
npm test                 # 20 tests (node:test): P0 unit + P1 API
npm run seed             # load the verified-safe maritime/geo seed listings
npm start                # catalog API on http://127.0.0.1:4100
```

Env: `PLANETAR_MARKET_DB` (default `planetar-market.db`), `PLANETAR_MARKET_PORT` (default `4100`).

## API

```
GET  /health                                   counts
GET  /schema                                   the market registry (registry/market.types.json)
GET  /objects/market:Listing                   list/search — ?q&kind&vertical&license&pricing(free|paid)&publisher&status&limit&offset
GET  /objects/market:Listing/:id               one listing, with provenance manifest + ODRL policy
GET  /objects/market:Listing/:id/sample        pre-purchase preview: sample + ODRL terms (attacks Arrow's paradox)
GET  /objects/market:Publisher[/:id]
POST /actions/market:publishListing            validate → eligibility gate → license→ODRL → manifest → store
POST /actions/market:takedownListing           notice-and-takedown ({ id, actor, reason })
```

### Publish example

```bash
curl -sX POST http://127.0.0.1:4100/actions/market:publishListing -H 'content-type: application/json' -d '{
  "title": "NOAA AIS — Salish Sea",
  "publisherName": "Zax Analytics",
  "kind": "dataset", "vertical": "maritime",
  "endpoint": "https://marinecadastre.gov/ais/",
  "pricing": { "model": "free" },
  "license": "public-domain",
  "provenance": { "source": "USCG NAIS", "method": "land-based receivers" },
  "attestation": { "ownsOrLicensed": true, "notBreachingSourceTos": true, "attestor": "Zax Analytics", "attestedNs": "0" }
}'
```

## The legal spine, in code

- **Index, not host** — a `Listing` is metadata + a link + ODRL + provenance; never the bytes (`src/listing.ts`).
- **Eligibility gate** (`checkEligibility`) — requires an affirmed rights attestation and blocks resale of contract-restricted commercial feeds (Spire/MarineTraffic/ORBCOMM…). Grounded in `RESEARCH-SCRAPING.md`.
- **License → ODRL** (`src/odrl.ts`) — CC-BY ⇒ `attribute` duty; CC-BY-SA / ODbL ⇒ `shareAlike`; Copernicus ⇒ mandatory `"Copernicus Sentinel data {year}"`; paid ⇒ `compensate` duty (the same metered hook x402 will use); proprietary ⇒ no redistribution.
- **Provenance + attestation** (`src/provenance.ts`) — one signed artifact does double duty: provenance and the legal gate.

## Layout

```
registry/market.types.json   market:* canonical types (served at /schema)
src/odrl.ts                  ODRL policy + license catalog + mapper
src/provenance.ts            provenance manifest + rights attestation
src/listing.ts               Listing model + validation + eligibility gate
src/publish.ts               Catalog: publish + takedown (returns {status, body})
src/store.ts                 SQLite catalog store (node:sqlite)
src/server.ts                Object API (node:http)
src/registry.ts              registry loader
src/id.ts                    UUIDv7 + ns timestamps
tools/seed.ts                verified-safe seed listings
test/p0.test.ts              ODRL mapping + eligibility (unit)
test/p1.test.ts              catalog API (integration)
```
