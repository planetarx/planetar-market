/*
 * p0.test.ts — types, license→ODRL mapping, and the eligibility gate.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPolicy, LICENSES, knownLicense } from "../src/odrl.ts";
import { validatePublishInput, checkEligibility } from "../src/listing.ts";
import type { PublishInput } from "../src/listing.ts";
import { attestationAffirmed } from "../src/provenance.ts";

const dutyActions = (p: ReturnType<typeof buildPolicy>): string[] => {
  const s = new Set<string>();
  for (const r of p.permission) for (const d of r.duty ?? []) s.add(d.action);
  return [...s];
};

test("CC-BY maps to an attribution duty, no share-alike", () => {
  const p = buildPolicy("L1", "cc-by-4.0", { model: "free" }, 2026);
  assert.ok(dutyActions(p).includes("attribute"));
  assert.ok(!dutyActions(p).includes("shareAlike"));
  assert.ok(p.permission.some((r) => r.action === "distribute"));
});

test("CC-BY-SA and ODbL map to a share-alike duty", () => {
  for (const lic of ["cc-by-sa-4.0", "odbl-1.0"]) {
    const p = buildPolicy("L1", lic, { model: "free" }, 2026);
    assert.ok(dutyActions(p).includes("shareAlike"), `${lic} should require shareAlike`);
    assert.ok(dutyActions(p).includes("attribute"), `${lic} should require attribution`);
  }
});

test("public-domain has no duties but is redistributable", () => {
  const p = buildPolicy("L1", "public-domain", { model: "free" }, 2026);
  assert.deepEqual(dutyActions(p), []);
  assert.ok(p.permission.some((r) => r.action === "distribute"));
});

test("Copernicus carries the mandatory attribution string for the given year", () => {
  const p = buildPolicy("L1", "copernicus", { model: "free" }, 2026);
  const attr = p.permission.flatMap((r) => r.duty ?? []).find((d) => d.action === "attribute");
  assert.ok(attr);
  assert.equal(attr.remedyText, "Copernicus Sentinel data 2026");
});

test("paid pricing attaches a compensate duty with a payAmount constraint", () => {
  const p = buildPolicy("L1", "proprietary", { model: "per-access", amount: 0.02, currency: "USD", unit: "query" }, 2026);
  const comp = p.permission.flatMap((r) => r.duty ?? []).find((d) => d.action === "compensate");
  assert.ok(comp);
  const pay = comp.constraint?.find((c) => c.leftOperand === "payAmount");
  assert.equal(pay?.rightOperand, 0.02);
  assert.equal(pay?.unit, "USD");
});

test("proprietary forbids onward redistribution", () => {
  const p = buildPolicy("L1", "proprietary", { model: "free" }, 2026);
  assert.ok(!p.permission.some((r) => r.action === "distribute"));
  assert.ok(p.prohibition.some((r) => r.action === "distribute"));
});

test("license catalog covers the seed-vertical licenses", () => {
  for (const id of ["public-domain", "cc-by-4.0", "cc-by-sa-4.0", "odbl-1.0", "copernicus", "proprietary"]) {
    assert.ok(knownLicense(id), `${id} should be known`);
    assert.ok(LICENSES[id].name);
  }
  assert.ok(!knownLicense("made-up-license"));
});

const goodInput = (over: Partial<PublishInput> = {}): PublishInput => ({
  title: "NOAA AIS — Salish Sea",
  publisherName: "Zax Analytics",
  kind: "dataset",
  vertical: "maritime",
  endpoint: "https://marinecadastre.gov/ais/",
  pricing: { model: "free" },
  license: "public-domain",
  provenance: { source: "USCG NAIS", method: "land-based receivers" },
  attestation: { ownsOrLicensed: true, notBreachingSourceTos: true, attestor: "Zax Analytics", attestedNs: "0" },
  ...over,
});

test("validatePublishInput rejects missing title / unknown license / underspecified paid pricing", () => {
  assert.ok(!validatePublishInput(goodInput({ title: "" })).ok);
  assert.ok(!validatePublishInput(goodInput({ license: "nope" })).ok);
  assert.ok(!validatePublishInput(goodInput({ pricing: { model: "per-access" } })).ok);
  assert.ok(validatePublishInput(goodInput()).ok);
});

test("eligibility: attestation must be affirmed", () => {
  assert.ok(!attestationAffirmed({ ownsOrLicensed: false, notBreachingSourceTos: true, attestor: "x", attestedNs: "0" }));
  const e = checkEligibility(goodInput({ attestation: { ownsOrLicensed: false, notBreachingSourceTos: true, attestor: "x", attestedNs: "0" } }));
  assert.ok(!e.eligible);
  assert.ok(e.reasons.some((r) => /attestation/i.test(r)));
});

test("eligibility: contract-restricted commercial AIS feeds are blocked", () => {
  const e = checkEligibility(goodInput({ provenance: { source: "Spire Maritime satellite AIS", method: "satellite" } }));
  assert.ok(!e.eligible);
  assert.ok(e.reasons.some((r) => /prohibited source/i.test(r)));

  // also caught via the endpoint host
  const e2 = checkEligibility(goodInput({ endpoint: "https://api.marinetraffic.com/exportvessels" }));
  assert.ok(!e2.eligible);
});

test("eligibility: a clean NOAA/Copernicus listing passes", () => {
  assert.ok(checkEligibility(goodInput()).eligible);
  assert.ok(checkEligibility(goodInput({ license: "copernicus", endpoint: "https://dataspace.copernicus.eu/" })).eligible);
});
