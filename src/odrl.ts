/*
 * odrl.ts — machine-readable rights for every listing (W3C ODRL).
 *
 * Why ODRL: it is a W3C Recommendation already adopted across JPEG Trust,
 * IDSA, Gaia-X and EUIPO (RESEARCH-LEGAL.md §B), so a listing's rights are
 * standards-aligned, not bespoke, and an agent can read the terms BEFORE it
 * buys. ODRL *expresses* rights; it does not *enforce* them — enforcement is
 * the metering layer's job (P2+). See DESIGN.md §4.
 *
 * The license→ODRL mapper encodes the open-license findings from
 * RESEARCH-SCRAPING.md: attribution (CC-BY / Copernicus) and share-alike
 * (CC-BY-SA / ODbL) become ODRL duties that surface to the buyer so the
 * *retrieving* agent can comply (the duty flows to the retriever, not the
 * index).
 */

import type { Pricing } from "./listing.ts";

/** A minimal ODRL policy (JSON-LD shape, kept as plain JSON). */
export interface OdrlConstraint {
  leftOperand: string;
  operator: string;
  rightOperand: unknown;
  unit?: string;
}
export interface OdrlDuty {
  action: string;
  constraint?: OdrlConstraint[];
  /** Human-readable hint (e.g. the exact required attribution string). */
  remedyText?: string;
}
export interface OdrlRule {
  target: string;
  action: string;
  duty?: OdrlDuty[];
  constraint?: OdrlConstraint[];
}
export interface OdrlPolicy {
  "@context": string;
  "@type": "Policy";
  uid: string;
  profile: string;
  permission: OdrlRule[];
  prohibition: OdrlRule[];
}

export interface LicenseDef {
  id: string;
  name: string;
  url: string;
  category: "open" | "public-domain" | "proprietary";
  requiresAttribution: boolean;
  shareAlike: boolean;
  /** Permits redistribution by the index/consumer (open + public-domain do). */
  redistributable: boolean;
  /** Required attribution string; `{year}` is substituted at publish time. */
  attributionText?: string;
  note?: string;
}

/**
 * The license catalog. Grounded in RESEARCH-SCRAPING.md seed-vertical findings:
 * Copernicus is open+resalable WITH mandatory attribution; NOAA land-AIS is US
 * public domain (carry the "foreign copyrights may apply" caveat).
 */
export const LICENSES: Record<string, LicenseDef> = {
  "public-domain": {
    id: "public-domain",
    name: "Public Domain / US Government work",
    url: "https://www.usa.gov/government-works",
    category: "public-domain",
    requiresAttribution: false,
    shareAlike: false,
    redistributable: true,
    note: "US-gov works are public domain in the US; foreign copyrights may apply (NOAA AIS caveat).",
  },
  "cc0-1.0": {
    id: "cc0-1.0",
    name: "Creative Commons CC0 1.0",
    url: "https://creativecommons.org/publicdomain/zero/1.0/",
    category: "public-domain",
    requiresAttribution: false,
    shareAlike: false,
    redistributable: true,
  },
  "cc-by-4.0": {
    id: "cc-by-4.0",
    name: "Creative Commons Attribution 4.0",
    url: "https://creativecommons.org/licenses/by/4.0/",
    category: "open",
    requiresAttribution: true,
    shareAlike: false,
    redistributable: true,
  },
  "cc-by-sa-4.0": {
    id: "cc-by-sa-4.0",
    name: "Creative Commons Attribution-ShareAlike 4.0",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
    category: "open",
    requiresAttribution: true,
    shareAlike: true,
    redistributable: true,
  },
  "odbl-1.0": {
    id: "odbl-1.0",
    name: "Open Database License 1.0",
    url: "https://opendatacommons.org/licenses/odbl/1-0/",
    category: "open",
    requiresAttribution: true,
    shareAlike: true,
    redistributable: true,
  },
  copernicus: {
    id: "copernicus",
    name: "Copernicus Sentinel Data Licence",
    url: "https://sentinel.esa.int/documents/247904/690755/Sentinel_Data_Legal_Notice",
    category: "open",
    requiresAttribution: true,
    shareAlike: false,
    redistributable: true,
    attributionText: "Copernicus Sentinel data {year}",
  },
  proprietary: {
    id: "proprietary",
    name: "Proprietary (publisher's own terms)",
    url: "",
    category: "proprietary",
    requiresAttribution: false,
    shareAlike: false,
    redistributable: false,
    note: "Rights governed by the listing's own terms + the per-access ODRL policy.",
  },
};

export function knownLicense(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(LICENSES, id);
}

/**
 * Build the ODRL policy for a listing from its declared license + pricing.
 * `targetUid` identifies the asset (the listing). `year` substitutes the
 * Copernicus-style attribution placeholder.
 */
export function buildPolicy(
  targetUid: string,
  licenseId: string,
  pricing: Pricing,
  year: number,
): OdrlPolicy {
  const lic = LICENSES[licenseId];
  if (!lic) throw new Error(`odrl: unknown license ${licenseId}`);

  const duties: OdrlDuty[] = [];

  if (lic.requiresAttribution) {
    duties.push({
      action: "attribute",
      remedyText: lic.attributionText
        ? lic.attributionText.replace("{year}", String(year))
        : `Attribute the source per ${lic.name}.`,
    });
  }
  if (lic.shareAlike) {
    duties.push({
      action: "shareAlike",
      remedyText: `Derivative databases made public must be released under ${lic.name}.`,
    });
  }
  // Paid listings attach a compensation duty — the same metered endpoint serves
  // human checkout now and x402 per-call micropayments later (DESIGN.md §6).
  if (pricing.model !== "free") {
    duties.push({
      action: "compensate",
      constraint: [
        {
          leftOperand: "payAmount",
          operator: "eq",
          rightOperand: pricing.amount ?? 0,
          unit: pricing.currency ?? "USD",
        },
        { leftOperand: "unit", operator: "eq", rightOperand: pricing.unit ?? pricing.model },
      ],
    });
  }

  const usePermission: OdrlRule = { target: targetUid, action: "use", duty: duties };
  const permission: OdrlRule[] = [usePermission];
  if (lic.redistributable) {
    permission.push({ target: targetUid, action: "distribute", duty: duties });
  }

  const prohibition: OdrlRule[] = [];
  if (!lic.redistributable) {
    // Proprietary: no onward redistribution beyond the granted access.
    prohibition.push({ target: targetUid, action: "distribute" });
  }

  return {
    "@context": "http://www.w3.org/ns/odrl.jsonld",
    "@type": "Policy",
    uid: `urn:planetar-market:policy:${targetUid}`,
    profile: "https://planetar.market/odrl/profile/v1",
    permission,
    prohibition,
  };
}
