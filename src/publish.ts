/*
 * publish.ts — the seller publish flow + notice-and-takedown.
 *
 * The Catalog turns a PublishInput into a stored market:Listing through the
 * pipeline that IS the product's legal+technical spine (DESIGN.md §7):
 *   validate → eligibility gate → license→ODRL → provenance manifest → store.
 * Returns {status, body} like planetar-ontology's ActionExecutor so it drops
 * straight into the Object API's POST /actions/:type handler.
 */

import { newId, nowNs, slugify } from "./id.ts";
import { buildPolicy } from "./odrl.ts";
import type { ProvenanceManifest } from "./provenance.ts";
import {
  validatePublishInput,
  checkEligibility,
} from "./listing.ts";
import type { Listing, PublishInput } from "./listing.ts";
import type { Store } from "./store.ts";

export interface ActionOutcome {
  status: number;
  body: unknown;
}

export class Catalog {
  #store: Store;

  constructor(store: Store) {
    this.#store = store;
  }

  /** market:publishListing */
  publish(raw: Record<string, unknown>): ActionOutcome {
    const input = raw as Partial<PublishInput>;

    // 1. structural validation
    const v = validatePublishInput(input);
    if (!v.ok) {
      return { status: 422, body: { error: "validation failed", errors: v.errors } };
    }
    const inp = input as PublishInput;

    // 2. legal eligibility gate
    const e = checkEligibility(inp);
    if (!e.eligible) {
      return { status: 422, body: { error: "listing ineligible", reasons: e.reasons } };
    }

    // 3. assemble the listing
    const id = newId();
    const ns = nowNs().toString();
    const slug = this.uniqueSlug(inp.title);
    const pricing = inp.pricing;
    const odrl = buildPolicy(id, inp.license, pricing, new Date().getFullYear());

    const provenance: ProvenanceManifest = {
      source: inp.provenance.source,
      method: inp.provenance.method,
      declaredLicense: inp.license,
      attestation: { ...inp.attestation, attestedNs: inp.attestation.attestedNs ?? ns },
      contentHash: inp.provenance.contentHash,
      walRef: inp.provenance.walRef,
      manifestNs: ns,
    };

    const publisherId = inp.publisherId ?? `pub:${slugify(inp.publisherName)}`;
    this.#store.upsertPublisher({
      id: publisherId,
      name: inp.publisherName,
      firstParty: /zax/i.test(inp.publisherName),
      createdNs: ns,
    });

    const listing: Listing = {
      id,
      slug,
      title: inp.title,
      description: inp.description ?? "",
      publisherId,
      publisherName: inp.publisherName,
      kind: inp.kind,
      vertical: inp.vertical ?? "other",
      schemaRef: inp.schemaRef,
      accessMode: inp.accessMode ?? "brokered-link",
      endpoint: inp.endpoint,
      sampleRef: inp.sampleRef,
      pricing,
      license: inp.license,
      odrl,
      provenance,
      status: "listed",
      createdNs: ns,
      updatedNs: ns,
    };

    this.#store.insertListing(listing);
    return { status: 201, body: { listing } };
  }

  /** market:takedownListing — notice-and-takedown. */
  takedown(raw: Record<string, unknown>): ActionOutcome {
    const id = typeof raw.id === "string" ? raw.id : "";
    const actor = typeof raw.actor === "string" ? raw.actor : "";
    const reason = typeof raw.reason === "string" ? raw.reason : "";
    if (!id) return { status: 400, body: { error: "id is required" } };
    if (!actor) return { status: 400, body: { error: "actor is required" } };

    const next = this.#store.setListingStatus(id, "taken-down", nowNs().toString());
    if (!next) return { status: 404, body: { error: `no listing with id ${id}` } };
    return { status: 200, body: { id, status: next.status, actor, reason } };
  }

  /** Append a short id suffix only if the base slug is already taken. */
  private uniqueSlug(title: string): string {
    const base = slugify(title);
    if (!this.#store.getListingBySlug(base)) return base;
    return `${base}-${newId().slice(0, 8)}`;
  }
}
