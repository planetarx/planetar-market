/*
 * seed.ts — load the verified-safe seed listings (RESEARCH-SCRAPING.md §"Seed
 * vertical rights"). Demonstrates being seller-zero: first-party + open-data
 * supply that primes liquidity before the third-party side opens.
 *
 *   PLANETAR_MARKET_DB=planetar-market.db npm run seed
 */

import { Store } from "../src/store.ts";
import { Catalog } from "../src/publish.ts";
import { nowNs } from "../src/id.ts";
import type { PublishInput } from "../src/listing.ts";

const dbPath = process.env.PLANETAR_MARKET_DB ?? "planetar-market.db";
const ns = nowNs().toString();
const zaxAttest = { ownsOrLicensed: true, notBreachingSourceTos: true, attestor: "Zax Analytics", attestedNs: ns };

const SEED: PublishInput[] = [
  {
    title: "NOAA Nationwide AIS — Salish Sea (historical)",
    description:
      "Land-based AIS vessel positions from the USCG NAIS, via NOAA MarineCadastre. US public domain. NOTE: foreign copyrights may apply (operator is Canadian); subject to NAVCEN T&Cs.",
    publisherName: "Zax Analytics",
    kind: "dataset",
    vertical: "maritime",
    schemaRef: "planetar:Vessel",
    accessMode: "brokered-link",
    endpoint: "https://marinecadastre.gov/ais/",
    sampleRef: "https://marinecadastre.gov/ais/#sample",
    pricing: { model: "free" },
    license: "public-domain",
    provenance: { source: "USCG Nationwide AIS (NAIS)", method: "~200 land-based NAIS receivers; NOAA MarineCadastre redistribution" },
    attestation: zaxAttest,
  },
  {
    title: "Copernicus Sentinel-1 SAR — Salish Sea scenes",
    description:
      "Sentinel-1 GRD SAR scenes (Copernicus). Free, full, open and resalable WITH mandatory attribution (ODRL carries the required 'Copernicus Sentinel data {year}' duty).",
    publisherName: "Zax Analytics",
    kind: "dataset",
    vertical: "geo",
    schemaRef: "planetar:Detection",
    accessMode: "brokered-link",
    endpoint: "https://dataspace.copernicus.eu/",
    sampleRef: "https://dataspace.copernicus.eu/#sentinel-1-sample",
    pricing: { model: "free" },
    license: "copernicus",
    provenance: { source: "Copernicus Sentinel-1", method: "ESA Sentinel-1 GRD via Copernicus Data Space Ecosystem" },
    attestation: zaxAttest,
  },
  {
    title: "Victoria dark-vessel re-ID track feed (first-party)",
    description:
      "Live re-identified vessel tracks for the Victoria operating area — first-party Zax product fusing AIS/SAR/EO/acoustic. Proprietary; per-access pricing (ODRL carries a compensate duty).",
    publisherName: "Zax Analytics",
    kind: "stream",
    vertical: "maritime",
    schemaRef: "planetar:Track",
    accessMode: "brokered-link",
    endpoint: "entity.track.pac",
    sampleRef: "https://planetar.market/samples/victoria-track.json",
    pricing: { model: "per-access", amount: 0.02, currency: "USD", unit: "track-update" },
    license: "proprietary",
    provenance: { source: "planetar fusion pipeline (Zax)", method: "cross-modal fusion + entity resolution over the planetar bus" },
    attestation: zaxAttest,
  },
];

const store = new Store(dbPath);
const catalog = new Catalog(store);

let ok = 0;
for (const input of SEED) {
  const out = catalog.publish(input);
  if (out.status === 201) {
    const { listing } = out.body as { listing: { slug: string; license: string; pricing: { model: string } } };
    console.error(`  ✓ ${listing.slug}  [${listing.license} · ${listing.pricing.model}]`);
    ok++;
  } else {
    console.error(`  ✗ ${input.title}: ${JSON.stringify(out.body)}`);
  }
}
console.error(`seeded ${ok}/${SEED.length} listings into ${dbPath} (total now ${store.count("listing")})`);
store.close();
