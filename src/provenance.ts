/*
 * provenance.ts — the verifiable provenance manifest carried by every listing.
 *
 * DESIGN.md §4 + §7: provenance is not metadata bolted on at listing time — it
 * is the moat. For P0-P1 the manifest records source, method, declared license,
 * and the publisher's SIGNED RIGHTS ATTESTATION (the artifact that does double
 * duty: provenance + the legal gate from RESEARCH-SCRAPING.md). Cryptographic
 * signing + WAL anchoring (`walRef`) land in P2 when delivery/metering exist.
 */

/**
 * The publisher's per-listing rights warranty. Both flags MUST be true for a
 * listing to be eligible — this is what negates the contributory-liability
 * "knowledge" prong and shifts upstream-rights / source-ToS-breach risk onto
 * the publisher (RESEARCH-SCRAPING.md findings #4, #5).
 */
export interface RightsAttestation {
  /** Publisher warrants it owns or is licensed, incl. the right to sublicense under the ODRL terms. */
  ownsOrLicensed: boolean;
  /** Publisher warrants the data was not obtained in breach of any source's ToS. */
  notBreachingSourceTos: boolean;
  /** Who attested (publisher id or legal name). */
  attestor: string;
  /** ns timestamp of the attestation, as a string. */
  attestedNs: string;
}

export interface ProvenanceManifest {
  /** Who/what produced the data, e.g. "USCG Nationwide AIS". */
  source: string;
  /** How it was produced, e.g. "~200 land-based NAIS receivers". */
  method: string;
  /** Declared license id (see odrl.ts LICENSES). */
  declaredLicense: string;
  attestation: RightsAttestation;
  /** Content hash for datasets (integrity); optional in P0-P1. */
  contentHash?: string;
  /** Stream lineage anchor into the bus WAL; populated in P2. */
  walRef?: { topic: string; offsetFrom?: string; offsetTo?: string };
  /** ns timestamp the manifest was assembled, as a string. */
  manifestNs: string;
}

/** True only if the attestation is complete AND both warranties are affirmed. */
export function attestationAffirmed(a: RightsAttestation | undefined | null): boolean {
  return (
    !!a &&
    a.ownsOrLicensed === true &&
    a.notBreachingSourceTos === true &&
    typeof a.attestor === "string" &&
    a.attestor.trim().length > 0
  );
}
