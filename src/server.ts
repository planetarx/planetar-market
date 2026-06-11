/*
 * server.ts — the catalog Object API (the OSDK-equivalent surface, mirrors
 * planetar-ontology/src/api/server.ts). Dependency-free node:http.
 *
 *   GET  /health
 *   GET  /schema                                   the market registry
 *   GET  /objects/market:Listing[?q&kind&vertical&license&pricing&publisher&status&limit&offset]
 *   GET  /objects/market:Listing/:id               one listing, with provenance + ODRL
 *   GET  /objects/market:Listing/:id/sample        pre-purchase preview (attacks Arrow's paradox)
 *   GET  /objects/market:Publisher[/:id]
 *   POST /actions/market:publishListing            the seller publish flow
 *   POST /actions/market:takedownListing           notice-and-takedown
 */

import http from "node:http";
import type { Catalog } from "./publish.ts";
import type { MarketRegistry } from "./registry.ts";
import type { Store } from "./store.ts";
import type { Listing, ListingStatus } from "./listing.ts";

export interface ApiServer {
  server: http.Server;
  listen(port: number, cb?: () => void): void;
  close(cb?: () => void): void;
}

function termsSummary(l: Listing): { license: string; duties: string[]; prohibitions: string[] } {
  const duties = new Set<string>();
  for (const rule of l.odrl.permission) for (const d of rule.duty ?? []) duties.add(d.action);
  return {
    license: l.license,
    duties: [...duties],
    prohibitions: l.odrl.prohibition.map((r) => r.action),
  };
}

function matchesFilters(l: Listing, q: URLSearchParams): boolean {
  const text = q.get("q");
  if (text) {
    const hay = `${l.title} ${l.description}`.toLowerCase();
    if (!hay.includes(text.toLowerCase())) return false;
  }
  if (q.get("kind") && l.kind !== q.get("kind")) return false;
  if (q.get("vertical") && l.vertical !== q.get("vertical")) return false;
  if (q.get("license") && l.license !== q.get("license")) return false;
  const pricing = q.get("pricing");
  if (pricing === "free" && l.pricing.model !== "free") return false;
  if (pricing === "paid" && l.pricing.model === "free") return false;
  const pub = q.get("publisher");
  if (pub && l.publisherId !== pub && !l.publisherName.toLowerCase().includes(pub.toLowerCase())) {
    return false;
  }
  return true;
}

export function createApiServer(
  store: Store,
  registry: MarketRegistry,
  catalog: Catalog,
): ApiServer {
  const send = (res: http.ServerResponse, status: number, body: unknown): void => {
    res.writeHead(status, {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
    });
    res.end(JSON.stringify(body));
  };

  const server = http.createServer((req, res) => {
    let url: URL;
    try {
      url = new URL(req.url ?? "/", "http://localhost");
    } catch {
      send(res, 400, { error: "bad url" });
      return;
    }
    const seg = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
    const method = req.method ?? "GET";

    try {
      // GET /health
      if (seg.length === 0 || (seg.length === 1 && seg[0] === "health")) {
        send(res, 200, {
          status: "ok",
          listings: store.count("listing"),
          publishers: store.count("publisher"),
        });
        return;
      }

      // GET /schema
      if (seg.length === 1 && seg[0] === "schema" && method === "GET") {
        send(res, 200, registry.raw);
        return;
      }

      // POST /actions/:actionType
      if (seg.length === 2 && seg[0] === "actions" && method === "POST") {
        const action = seg[1];
        readJsonBody(req, (err, params) => {
          if (err) {
            send(res, 400, { error: `bad request body: ${err.message}` });
            return;
          }
          if (action === "market:publishListing") {
            const out = catalog.publish(params);
            send(res, out.status, out.body);
          } else if (action === "market:takedownListing") {
            const out = catalog.takedown(params);
            send(res, out.status, out.body);
          } else {
            send(res, 404, { error: `unknown action: ${action}` });
          }
        });
        return;
      }

      // /objects/...
      if (seg[0] === "objects" && method === "GET") {
        const type = seg[1];
        if (!type || !registry.hasObjectType(type)) {
          send(res, 404, { error: `unknown object type: ${type ?? "(none)"}` });
          return;
        }

        if (type === "market:Listing") {
          // GET /objects/market:Listing
          if (seg.length === 2) {
            const limit = clampInt(url.searchParams.get("limit"), 100, 1, 1000);
            const offset = clampInt(url.searchParams.get("offset"), 0, 0, 1e9);
            const status = (url.searchParams.get("status") as ListingStatus | "all") ?? "listed";
            const all = store.listListings(status === "all" ? "all" : status, 1000, 0);
            const filtered = all.filter((l) => matchesFilters(l, url.searchParams));
            const page = filtered.slice(offset, offset + limit);
            send(res, 200, { type, count: page.length, total: filtered.length, objects: page });
            return;
          }
          const listing = store.getListing(seg[2]);
          if (!listing) {
            send(res, 404, { error: `no market:Listing with id ${seg[2]}` });
            return;
          }
          // GET /objects/market:Listing/:id
          if (seg.length === 3) {
            send(res, 200, listing);
            return;
          }
          // GET /objects/market:Listing/:id/sample
          if (seg.length === 4 && seg[3] === "sample") {
            send(res, 200, {
              id: listing.id,
              title: listing.title,
              schemaRef: listing.schemaRef ?? null,
              sampleRef: listing.sampleRef ?? null,
              pricing: listing.pricing,
              terms: termsSummary(listing),
              provenance: listing.provenance,
            });
            return;
          }
          send(res, 404, { error: "not found" });
          return;
        }

        if (type === "market:Publisher") {
          if (seg.length === 2) {
            const pubs = store.listPublishers();
            send(res, 200, { type, count: pubs.length, objects: pubs });
            return;
          }
          const pub = store.getPublisher(seg[2]);
          if (!pub) {
            send(res, 404, { error: `no market:Publisher with id ${seg[2]}` });
            return;
          }
          send(res, 200, pub);
          return;
        }

        // declared-but-not-yet-served types (AccessGrant/UsageReceipt — P2/P3)
        send(res, 501, { error: `${type} is declared but not served in P0-P1` });
        return;
      }

      send(res, 404, { error: "not found" });
    } catch (e) {
      send(res, 500, { error: (e as Error).message });
    }
  });

  return {
    server,
    listen: (port, cb) => server.listen(port, cb),
    close: (cb) => server.close(cb),
  };
}

function clampInt(raw: string | null, dflt: number, lo: number, hi: number): number {
  const n = raw == null ? dflt : Number(raw);
  if (!Number.isFinite(n)) return dflt;
  return Math.min(hi, Math.max(lo, Math.trunc(n)));
}

function readJsonBody(
  req: http.IncomingMessage,
  cb: (err: Error | null, body: Record<string, unknown>) => void,
): void {
  const chunks: Buffer[] = [];
  let size = 0;
  req.on("data", (c: Buffer) => {
    size += c.length;
    if (size > 1 << 20) {
      req.destroy();
      cb(new Error("body too large"), {});
      return;
    }
    chunks.push(c);
  });
  req.on("end", () => {
    const raw = Buffer.concat(chunks).toString("utf8").trim();
    if (!raw) {
      cb(null, {});
      return;
    }
    try {
      cb(null, JSON.parse(raw) as Record<string, unknown>);
    } catch (e) {
      cb(e as Error, {});
    }
  });
  req.on("error", (e) => cb(e, {}));
}
