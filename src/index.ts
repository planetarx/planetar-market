/*
 * index.ts — planetar-market entrypoint (P0-P1: catalog + publish).
 *
 * Stands up the catalog Object API over a SQLite store. No bus dependency yet —
 * the bus/WAL hooks (delivery, metering, AP2 mandates) arrive in P2+. Run:
 *   node src/index.ts      (or: npm start)
 *   npm run seed           (load the verified-safe maritime seed listings)
 */

import { MarketRegistry } from "./registry.ts";
import { Store } from "./store.ts";
import { Catalog } from "./publish.ts";
import { createApiServer } from "./server.ts";

const dbPath = process.env.PLANETAR_MARKET_DB ?? "planetar-market.db";
const apiPort = Number(process.env.PLANETAR_MARKET_PORT ?? 4100);

const store = new Store(dbPath);
const registry = MarketRegistry.load();
const catalog = new Catalog(store);
const api = createApiServer(store, registry, catalog);

api.listen(apiPort, () =>
  console.error(
    `planetar-market — db=${dbPath} registry=v${registry.version} ` +
      `· catalog API on http://127.0.0.1:${apiPort} ` +
      `(listings=${store.count("listing")} publishers=${store.count("publisher")})`,
  ),
);

const shutdown = (): void => {
  api.close();
  store.close();
  console.error("[planetar-market] stopped");
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
