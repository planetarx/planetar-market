/*
 * registry.ts — loads the market:* canonical types (registry/market.types.json)
 * and serves them at GET /schema. Mirrors planetar-ontology's registry loader;
 * the full registry is the git-vault model per ARCH-canonical-data-model.md.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

export interface MarketRegistryJson {
  version: string;
  note?: string;
  namespaces?: unknown[];
  objectTypes: Record<string, unknown>;
  actionTypes?: Record<string, unknown>;
}

export class MarketRegistry {
  readonly version: string;
  readonly raw: MarketRegistryJson;

  constructor(json: MarketRegistryJson) {
    this.version = json.version;
    this.raw = json;
  }

  hasObjectType(name: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.raw.objectTypes, name);
  }

  static load(path?: string): MarketRegistry {
    const p = path ?? join(import.meta.dirname, "..", "registry", "market.types.json");
    return new MarketRegistry(JSON.parse(readFileSync(p, "utf8")) as MarketRegistryJson);
  }
}
