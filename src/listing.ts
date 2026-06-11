/*
 * listing.ts — the market:Listing model + input validation + eligibility gate.
 *
 * A Listing is pure metadata: a link, an ODRL policy, and a provenance
 * manifest — NEVER the data bytes (DESIGN.md §1, "index, not host"). The
 * eligibility gate encodes the publisher-eligibility framework from
 * RESEARCH-SCRAPING.md §"Publisher-Eligibility Framework": a listing must carry
 * an affirmed rights attestation, declare a known license, and not resell a
 * contract-restricted commercial feed.
 */

import { knownLicense } from "./odrl.ts";
import type { OdrlPolicy } from "./odrl.ts";
import { attestationAffirmed } from "./provenance.ts";
import type { ProvenanceManifest, RightsAttestation } from "./provenance.ts";

export type ListingKind = "dataset" | "stream";
export type AccessMode = "brokered-link" | "metered-gateway";
export type PricingModel = "free" | "per-access" | "subscription" | "per-query";
export type ListingStatus = "listed" | "suspended" | "taken-down";

export const LISTING_KINDS: ListingKind[] = ["dataset", "stream"];
export const ACCESS_MODES: AccessMode[] = ["brokered-link", "metered-gateway"];
export const PRICING_MODELS: PricingModel[] = ["free", "per-access", "subscription", "per-query"];

export interface Pricing {
  model: PricingModel;
  amount?: number;
  currency?: string;
  /** Billing unit for metered models, e.g. "query", "MB", "stream-second". */
  unit?: string;
}

/** The persisted listing (also the serialized API shape). */
export interface Listing {
  id: string;
  slug: string;
  title: string;
  description: string;
  publisherId: string;
  publisherName: string;
  kind: ListingKind;
  vertical: string;
  /** Registry type the data conforms to (lets an agent parse it). Optional. */
  schemaRef?: string;
  accessMode: AccessMode;
  /** Publisher's delivery URL (dataset) or bus topic (stream). NOT stored bytes. */
  endpoint: string;
  /** Free sample / schema preview — attacks Arrow's Information Paradox (DESIGN.md §8). */
  sampleRef?: string;
  pricing: Pricing;
  license: string;
  odrl: OdrlPolicy;
  provenance: ProvenanceManifest;
  status: ListingStatus;
  createdNs: string;
  updatedNs: string;
}

/** The request body for market:publishListing. */
export interface PublishInput {
  title: string;
  description?: string;
  publisherId?: string;
  publisherName: string;
  kind: ListingKind;
  vertical?: string;
  schemaRef?: string;
  accessMode?: AccessMode;
  endpoint: string;
  sampleRef?: string;
  pricing: Pricing;
  license: string;
  provenance: {
    source: string;
    method: string;
    contentHash?: string;
    walRef?: { topic: string; offsetFrom?: string; offsetTo?: string };
  };
  attestation: RightsAttestation;
}

/**
 * Contract-restricted sources that may NOT be resold/indexed for resale.
 * Commercial satellite AIS feeds are licensed under ToS that bar redistribution
 * (RESEARCH-SCRAPING.md finding #6) — reselling them is a breach-of-contract /
 * tortious-interference risk, distinct from copyright.
 */
export const PROHIBITED_SOURCES: { pattern: RegExp; name: string }[] = [
  { pattern: /spire/i, name: "Spire (commercial satellite AIS)" },
  { pattern: /marinetraffic/i, name: "MarineTraffic (commercial AIS)" },
  { pattern: /orbcomm/i, name: "ORBCOMM (commercial satellite AIS)" },
  { pattern: /fleetmon/i, name: "FleetMon (commercial AIS)" },
  { pattern: /\bkpler\b/i, name: "Kpler (commercial maritime data)" },
  { pattern: /vesselfinder/i, name: "VesselFinder (commercial AIS)" },
];

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

/** Structural validation of a publish request (shape, enums, required fields). */
export function validatePublishInput(input: Partial<PublishInput>): ValidationResult {
  const errors: string[] = [];
  const req = (cond: boolean, msg: string): void => {
    if (!cond) errors.push(msg);
  };

  req(typeof input.title === "string" && input.title.trim().length > 0, "title is required");
  req(
    typeof input.publisherName === "string" && input.publisherName.trim().length > 0,
    "publisherName is required",
  );
  req(typeof input.endpoint === "string" && input.endpoint.trim().length > 0, "endpoint is required");
  req(
    typeof input.kind === "string" && LISTING_KINDS.includes(input.kind as ListingKind),
    `kind must be one of ${LISTING_KINDS.join(", ")}`,
  );
  if (input.accessMode !== undefined) {
    req(
      ACCESS_MODES.includes(input.accessMode),
      `accessMode must be one of ${ACCESS_MODES.join(", ")}`,
    );
  }
  req(typeof input.license === "string" && knownLicense(input.license), `unknown license: ${input.license ?? "(none)"}`);

  const p = input.pricing;
  req(!!p && PRICING_MODELS.includes(p.model), `pricing.model must be one of ${PRICING_MODELS.join(", ")}`);
  if (p && p.model !== "free") {
    req(typeof p.amount === "number" && p.amount > 0, "paid pricing requires a positive amount");
    req(typeof p.currency === "string" && p.currency.length > 0, "paid pricing requires a currency");
  }

  const prov = input.provenance;
  req(!!prov && typeof prov.source === "string" && prov.source.trim().length > 0, "provenance.source is required");
  req(!!prov && typeof prov.method === "string" && prov.method.trim().length > 0, "provenance.method is required");

  req(!!input.attestation, "attestation is required");

  return { ok: errors.length === 0, errors };
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
}

/**
 * The legal eligibility gate. Run AFTER structural validation passes.
 * Negates the contributory-liability knowledge prong (affirmed attestation)
 * and blocks resale of contract-restricted feeds (prohibited sources).
 */
export function checkEligibility(input: PublishInput): EligibilityResult {
  const reasons: string[] = [];

  if (!attestationAffirmed(input.attestation)) {
    reasons.push(
      "rights attestation not affirmed: publisher must warrant (a) it owns or is licensed " +
        "to the data incl. the right to sublicense, and (b) it did not obtain the data in breach of any source ToS",
    );
  }

  const haystack = `${input.provenance?.source ?? ""} ${input.endpoint ?? ""} ${input.publisherName ?? ""}`;
  for (const { pattern, name } of PROHIBITED_SOURCES) {
    if (pattern.test(haystack)) {
      reasons.push(
        `prohibited source: ${name} is a contract-restricted commercial feed and may not be resold/indexed for resale ` +
          "(RESEARCH-SCRAPING.md finding #6)",
      );
      break;
    }
  }

  return { eligible: reasons.length === 0, reasons };
}
