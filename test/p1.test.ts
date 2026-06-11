/*
 * p1.test.ts — the catalog Object API: publish, list/search, sample, takedown.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { Store } from "../src/store.ts";
import { MarketRegistry } from "../src/registry.ts";
import { Catalog } from "../src/publish.ts";
import { createApiServer } from "../src/server.ts";
import type { ApiServer } from "../src/server.ts";
import type { PublishInput } from "../src/listing.ts";

interface Ctx {
  base: string;
  api: ApiServer;
  store: Store;
}

async function withServer(fn: (ctx: Ctx) => Promise<void>): Promise<void> {
  const store = new Store(":memory:");
  const registry = MarketRegistry.load();
  const catalog = new Catalog(store);
  const api = createApiServer(store, registry, catalog);
  await new Promise<void>((resolve) => api.listen(0, resolve));
  const port = (api.server.address() as AddressInfo).port;
  try {
    await fn({ base: `http://127.0.0.1:${port}`, api, store });
  } finally {
    api.close();
    store.close();
  }
}

const noaa = (over: Partial<PublishInput> = {}): PublishInput => ({
  title: "NOAA AIS — Salish Sea",
  description: "land-based AIS",
  publisherName: "Zax Analytics",
  kind: "dataset",
  vertical: "maritime",
  endpoint: "https://marinecadastre.gov/ais/",
  sampleRef: "https://marinecadastre.gov/ais/#sample",
  pricing: { model: "free" },
  license: "public-domain",
  provenance: { source: "USCG NAIS", method: "land receivers" },
  attestation: { ownsOrLicensed: true, notBreachingSourceTos: true, attestor: "Zax", attestedNs: "0" },
  ...over,
});

const post = (base: string, action: string, body: unknown): Promise<Response> =>
  fetch(`${base}/actions/${action}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("GET /health reports zero listings on a fresh store", async () => {
  await withServer(async ({ base }) => {
    const j = await (await fetch(`${base}/health`)).json();
    assert.equal(j.status, "ok");
    assert.equal(j.listings, 0);
  });
});

test("GET /schema serves the market registry", async () => {
  await withServer(async ({ base }) => {
    const j = await (await fetch(`${base}/schema`)).json();
    assert.equal(j.version, "0.1.0");
    assert.ok(j.objectTypes["market:Listing"]);
    assert.ok(j.actionTypes["market:publishListing"]);
  });
});

test("publishListing creates a listing with an ODRL policy and affirmed provenance", async () => {
  await withServer(async ({ base }) => {
    const r = await post(base, "market:publishListing", noaa());
    assert.equal(r.status, 201);
    const { listing } = await r.json();
    assert.equal(listing.status, "listed");
    assert.equal(listing.license, "public-domain");
    assert.equal(listing.odrl["@type"], "Policy");
    assert.equal(listing.provenance.attestation.ownsOrLicensed, true);
    assert.ok(listing.slug);

    const list = await (await fetch(`${base}/objects/market:Listing`)).json();
    assert.equal(list.count, 1);
    assert.equal(list.objects[0].title, "NOAA AIS — Salish Sea");

    // the publisher was upserted
    const pubs = await (await fetch(`${base}/objects/market:Publisher`)).json();
    assert.equal(pubs.count, 1);
    assert.equal(pubs.objects[0].firstParty, true);
  });
});

test("GET /objects/market:Listing/:id returns provenance + ODRL; /sample previews terms", async () => {
  await withServer(async ({ base }) => {
    const { listing } = await (await post(base, "market:publishListing", noaa({ license: "copernicus", endpoint: "https://dataspace.copernicus.eu/" }))).json();

    const one = await (await fetch(`${base}/objects/market:Listing/${listing.id}`)).json();
    assert.equal(one.id, listing.id);
    assert.ok(one.odrl.permission.length > 0);

    const sample = await (await fetch(`${base}/objects/market:Listing/${listing.id}/sample`)).json();
    assert.equal(sample.sampleRef, listing.sampleRef);
    assert.ok(sample.terms.duties.includes("attribute"));
    assert.equal(sample.terms.license, "copernicus");
  });
});

test("publishListing rejects a prohibited commercial AIS source (422)", async () => {
  await withServer(async ({ base }) => {
    const r = await post(base, "market:publishListing", noaa({ provenance: { source: "Spire satellite AIS", method: "sat" } }));
    assert.equal(r.status, 422);
    const j = await r.json();
    assert.ok(j.reasons.some((x: string) => /prohibited source/i.test(x)));
  });
});

test("publishListing rejects an unaffirmed attestation (422)", async () => {
  await withServer(async ({ base }) => {
    const r = await post(base, "market:publishListing", noaa({ attestation: { ownsOrLicensed: false, notBreachingSourceTos: true, attestor: "x", attestedNs: "0" } }));
    assert.equal(r.status, 422);
  });
});

test("GET /objects/market:Listing filters by vertical and pricing", async () => {
  await withServer(async ({ base }) => {
    await post(base, "market:publishListing", noaa()); // maritime, free
    await post(base, "market:publishListing", noaa({ title: "Sentinel-1 scenes", vertical: "geo", license: "copernicus", endpoint: "https://dataspace.copernicus.eu/" }));
    await post(base, "market:publishListing", noaa({ title: "Paid track feed", vertical: "maritime", license: "proprietary", endpoint: "entity.track.pac", pricing: { model: "per-access", amount: 0.02, currency: "USD", unit: "u" } }));

    assert.equal((await (await fetch(`${base}/objects/market:Listing`)).json()).count, 3);
    assert.equal((await (await fetch(`${base}/objects/market:Listing?vertical=geo`)).json()).count, 1);
    assert.equal((await (await fetch(`${base}/objects/market:Listing?vertical=maritime`)).json()).count, 2);
    assert.equal((await (await fetch(`${base}/objects/market:Listing?pricing=paid`)).json()).count, 1);
    assert.equal((await (await fetch(`${base}/objects/market:Listing?pricing=free`)).json()).count, 2);
    assert.equal((await (await fetch(`${base}/objects/market:Listing?q=sentinel`)).json()).count, 1);
  });
});

test("takedownListing hides a listing from the default list but keeps it addressable", async () => {
  await withServer(async ({ base }) => {
    const { listing } = await (await post(base, "market:publishListing", noaa())).json();
    assert.equal((await (await fetch(`${base}/objects/market:Listing`)).json()).count, 1);

    const td = await post(base, "market:takedownListing", { id: listing.id, actor: "ops@zax", reason: "DMCA notice #1" });
    assert.equal(td.status, 200);

    assert.equal((await (await fetch(`${base}/objects/market:Listing`)).json()).count, 0);
    assert.equal((await (await fetch(`${base}/objects/market:Listing?status=all`)).json()).count, 1);

    // still resolvable by id, now marked taken-down
    const one = await (await fetch(`${base}/objects/market:Listing/${listing.id}`)).json();
    assert.equal(one.status, "taken-down");
  });
});

test("unknown object type 404s; unimplemented declared type 501s", async () => {
  await withServer(async ({ base }) => {
    assert.equal((await fetch(`${base}/objects/market:Nope`)).status, 404);
    assert.equal((await fetch(`${base}/objects/market:AccessGrant`)).status, 501);
  });
});
