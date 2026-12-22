#!/usr/bin/env bun
/**
 * scripts/db-seed.ts
 *
 * Seeds curated.db from src/data/places.ts if you have one, otherwise from the
 * fictional sample cafes.
 * Run once (or with --reset to wipe + reseed):
 *
 *   bun run db:seed
 *   bun run db:seed --reset
 */

import { db } from "../server/db/client";
import { places as placesTable } from "../server/db/schema";
import { eq } from "drizzle-orm";
import { existsSync } from "fs";
import { join } from "path";
import { buildSamplePlaces } from "../src/data/sample-places";
import type { Place } from "../src/types/place";

// A personal, gitignored list wins if there is one; everyone else gets samples.
const PERSONAL = join(import.meta.dir, "../src/data/places.ts");
const rawPlaces: Place[] = existsSync(PERSONAL)
  ? (await import(PERSONAL)).places
  : await buildSamplePlaces();

const isReset = process.argv.includes("--reset");

if (isReset) {
  console.log("🗑️   Clearing existing places…");
  db.delete(placesTable).run();
}

console.log(`\n📦  Seeding ${rawPlaces.length} places into curated.db…\n`);

let inserted = 0;
let skipped = 0;

for (const place of rawPlaces) {
  // Skip if already exists (upsert-style: skip unless --reset)
  const existing = db
    .select({ id: placesTable.id })
    .from(placesTable)
    .where(eq(placesTable.id, place.id))
    .get();

  if (existing && !isReset) {
    console.log(`   ↩  ${place.name}, already in DB, skipping`);
    skipped++;
    continue;
  }

  db.insert(placesTable)
    .values({
      id: place.id,
      name: place.name,
      city: place.city,
      area: place.area,
      address: place.address,
      lat: place.coordinates.lat,
      lng: place.coordinates.lng,
      googlePlaceId: place.googlePlaceId ?? null,
      photos: JSON.stringify(place.photos),
      googleRating: place.googleRating ?? null,
      totalRatings: place.totalRatings ?? null,
      openingHours: JSON.stringify(place.openingHours),
      website: place.website ?? null,
      instagram: place.instagram ?? null,
      curatorNote: place.curatorNote ?? null,
      wfcPlugs: place.wfc.plugs,
      wfcPrayerRoom: place.wfc.prayerRoom,
      wfcNoiseLevel: place.wfc.noiseLevel,
      wfcParking: place.wfc.parking,
      wfcWifiAvailable: place.wfc.wifi.available,
      wfcWifiSpeed: place.wfc.wifi.speed ?? null,
      wfcWifiPassword: place.wfc.wifi.requiresPassword,
      wfcSeatingTypes: JSON.stringify(place.wfc.seating.types),
      wfcSeatingCapacity: place.wfc.seating.capacity,
      wfcTimeLimitHours: place.wfc.seating.timeLimitHours ?? null,
      wfcCoffeeSpecialty: place.wfc.menu.coffeeSpecialty,
      wfcNonCoffee: place.wfc.menu.nonCoffee,
      wfcFood: place.wfc.menu.food,
      wfcMenuHighlights: JSON.stringify(place.wfc.menu.highlights ?? []),
      wfcPriceRange: place.wfc.menu.priceRange,
      tags: JSON.stringify(place.tags),
      lastVerified: place.lastVerified,
      verdict: place.verdict ? JSON.stringify(place.verdict) : null,
    })
    .onConflictDoUpdate({
      target: placesTable.id,
      set: {
        name: place.name,
        updatedAt: new Date().toISOString(),
      },
    })
    .run();

  console.log(`   ✓  ${place.name} (${place.city})`);
  inserted++;
}

console.log(`\n✅  Done. ${inserted} inserted/updated, ${skipped} skipped.\n`);
