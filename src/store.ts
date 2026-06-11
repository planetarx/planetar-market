/*
 * store.ts — the catalog store, backed by node:sqlite (mirrors planetar-ontology).
 *
 * Stores LISTINGS and PUBLISHERS only — never the data bytes (index, not host).
 * The full Listing object is persisted as JSON in `body`; a few columns are
 * denormalised for ordering/filtering. P0-P1 scope; AccessGrant/UsageReceipt
 * tables land in P2-P3.
 */

import { DatabaseSync } from "node:sqlite";
import type { StatementSync } from "node:sqlite";
import type { Listing, ListingStatus } from "./listing.ts";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS publisher (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  first_party INTEGER NOT NULL DEFAULT 0,
  created_ns  INTEGER
);

CREATE TABLE IF NOT EXISTS listing (
  id         TEXT PRIMARY KEY,        -- UUIDv7
  slug       TEXT,
  status     TEXT NOT NULL,           -- listed | suspended | taken-down
  created_ns INTEGER,
  updated_ns INTEGER,
  body       TEXT NOT NULL            -- JSON: the full Listing
);
CREATE INDEX IF NOT EXISTS listing_status ON listing(status);
CREATE INDEX IF NOT EXISTS listing_slug   ON listing(slug);
`;

export interface PublisherRecord {
  id: string;
  name: string;
  firstParty: boolean;
  createdNs: string;
}

const COUNTABLE = new Set(["listing", "publisher"]);

export class Store {
  readonly db: DatabaseSync;
  #insListing: StatementSync;
  #updListing: StatementSync;
  #setStatus: StatementSync;
  #getListing: StatementSync;
  #getBySlug: StatementSync;
  #listByStatus: StatementSync;
  #listAll: StatementSync;
  #upsertPub: StatementSync;
  #getPub: StatementSync;
  #listPubs: StatementSync;

  constructor(path: string = ":memory:") {
    this.db = new DatabaseSync(path);
    this.db.exec("PRAGMA journal_mode = WAL;");
    this.db.exec(SCHEMA);

    this.#insListing = this.db.prepare(
      `INSERT INTO listing (id, slug, status, created_ns, updated_ns, body)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    this.#updListing = this.db.prepare(
      `UPDATE listing SET slug = ?, status = ?, updated_ns = ?, body = ? WHERE id = ?`,
    );
    this.#setStatus = this.db.prepare(
      `UPDATE listing SET status = ?, updated_ns = ?, body = ? WHERE id = ?`,
    );
    this.#getListing = this.db.prepare(`SELECT body FROM listing WHERE id = ?`);
    this.#getBySlug = this.db.prepare(`SELECT body FROM listing WHERE slug = ?`);
    this.#listByStatus = this.db.prepare(
      `SELECT body FROM listing WHERE status = ? ORDER BY updated_ns DESC LIMIT ? OFFSET ?`,
    );
    this.#listAll = this.db.prepare(
      `SELECT body FROM listing ORDER BY updated_ns DESC LIMIT ? OFFSET ?`,
    );

    this.#upsertPub = this.db.prepare(
      `INSERT INTO publisher (id, name, first_party, created_ns) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, first_party = excluded.first_party`,
    );
    this.#getPub = this.db.prepare(`SELECT * FROM publisher WHERE id = ?`);
    this.#listPubs = this.db.prepare(`SELECT * FROM publisher ORDER BY created_ns DESC`);
    // created_ns exceeds 2^53 — read publisher integer columns as BigInt.
    this.#getPub.setReadBigInts(true);
    this.#listPubs.setReadBigInts(true);
  }

  insertListing(l: Listing): void {
    this.#insListing.run(
      l.id, l.slug, l.status, BigInt(l.createdNs), BigInt(l.updatedNs), JSON.stringify(l),
    );
  }

  updateListing(l: Listing): void {
    this.#updListing.run(l.slug, l.status, BigInt(l.updatedNs), JSON.stringify(l), l.id);
  }

  setListingStatus(id: string, status: ListingStatus, updatedNs: string): Listing | null {
    const cur = this.getListing(id);
    if (!cur) return null;
    const next: Listing = { ...cur, status, updatedNs };
    this.#setStatus.run(status, BigInt(updatedNs), JSON.stringify(next), id);
    return next;
  }

  getListing(id: string): Listing | null {
    const row = this.#getListing.get(id) as { body: string } | undefined;
    return row ? (JSON.parse(row.body) as Listing) : null;
  }

  getListingBySlug(slug: string): Listing | null {
    const row = this.#getBySlug.get(slug) as { body: string } | undefined;
    return row ? (JSON.parse(row.body) as Listing) : null;
  }

  /** List listings. Defaults to status="listed"; pass "all" to include suspended/taken-down. */
  listListings(status: ListingStatus | "all" = "listed", limit = 100, offset = 0): Listing[] {
    const rows =
      status === "all"
        ? (this.#listAll.all(limit, offset) as { body: string }[])
        : (this.#listByStatus.all(status, limit, offset) as { body: string }[]);
    return rows.map((r) => JSON.parse(r.body) as Listing);
  }

  upsertPublisher(p: PublisherRecord): void {
    this.#upsertPub.run(p.id, p.name, p.firstParty ? 1 : 0, BigInt(p.createdNs));
  }

  getPublisher(id: string): PublisherRecord | null {
    const row = this.#getPub.get(id) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: row.id as string,
      name: row.name as string,
      firstParty: Number(row.first_party) === 1,
      createdNs: String(row.created_ns),
    };
  }

  listPublishers(): PublisherRecord[] {
    return (this.#listPubs.all() as Record<string, unknown>[]).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      firstParty: Number(row.first_party) === 1,
      createdNs: String(row.created_ns),
    }));
  }

  count(table: string): number {
    if (!COUNTABLE.has(table)) throw new Error(`store: unknown table ${table}`);
    const row = this.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number };
    return row.n;
  }

  close(): void {
    this.db.close();
  }
}
