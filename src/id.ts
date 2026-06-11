/*
 * id.ts — UUIDv7 + ns-timestamp helpers.
 *
 * Same scheme as ~/github/sness23/zmesg's codec so marketplace ids sort in the
 * same time order as bus envelope ids. ns timestamps are carried as bigint and
 * serialized to string (they exceed 2^53), matching planetar-ontology.
 */

import { randomFillSync } from "node:crypto";

/** Nanoseconds since the epoch as a bigint (ms resolution, ns units). */
export function nowNs(): bigint {
  return BigInt(Date.now()) * 1_000_000n;
}

/** Generate a UUIDv7 (time-ordered) as 16 raw bytes. */
export function uuid7(): Buffer {
  const b = Buffer.alloc(16);
  randomFillSync(b);
  const ms = BigInt(Date.now());
  b[0] = Number((ms >> 40n) & 0xffn);
  b[1] = Number((ms >> 32n) & 0xffn);
  b[2] = Number((ms >> 24n) & 0xffn);
  b[3] = Number((ms >> 16n) & 0xffn);
  b[4] = Number((ms >> 8n) & 0xffn);
  b[5] = Number(ms & 0xffn);
  b[6] = (b[6] & 0x0f) | 0x70; // version 7
  b[8] = (b[8] & 0x3f) | 0x80; // variant 10
  return b;
}

export function uuidToString(b: Buffer): string {
  const h = b.toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/** A fresh marketplace object id. */
export function newId(): string {
  return uuidToString(uuid7());
}

/** kebab-case slug from a title (for human-readable listing identifiers). */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "listing";
}
