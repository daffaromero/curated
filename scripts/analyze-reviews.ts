#!/usr/bin/env bun
/**
 * scripts/analyze-reviews.ts
 *
 * Main review analysis pipeline for Curated.
 *
 * Usage:
 *   GOOGLE_PLACES_API_KEY=xxx OPENAI_API_KEY=yyy bun run scripts/analyze-reviews.ts
 *
 * Flags:
 *   --place <id>          Analyze a single place ID (default: all)
 *   --dry-run             Print analysis, don't suggest applying anything
 *   --no-llm              Skip the LLM pass (keyword-only, free)
 *   --confidence <0–1>    Min confidence to apply a suggested update (default 0.6)
 *   --output <path>       Write full analysis JSON to a file (for inspection)
 *
 * What it does:
 *   1. Fetch reviews for each place via Google Places API
 *   2. Extract WFC signals per review (keyword + optional LLM pass)
 *   3. Aggregate signals with confidence weighting
 *   4. Compute trend windows and popularity metrics
 *   5. Suggest updates to the WFC fields
 *   6. Print a ranked "trending" list
 */

import { writeFileSync } from "fs";
import { resolve } from "path";
import { parseArgs } from "util";
import { db } from "../server/db/client";
import { places as placesTable } from "../server/db/schema";
import { placeDetails, toRawReviews } from "./lib/places-api";
import { batchExtractSignals } from "./lib/signal-extractor";
import { aggregateSignals, scoresToWfcUpdates } from "./lib/aggregator";
import { analyzeTrends, computePopularity, trendingScore } from "./lib/trend-analyzer";
import type { RawReview, PlaceAnalysis } from "../src/types/review";

// ─── Config ───────────────────────────────────────────────────────────────────

const GOOGLE_KEY = process.env.GOOGLE_PLACES_API_KEY;
const OPENAI_KEY = process.env.OPENAI_API_KEY;

const { values: args } = parseArgs({
  options: {
    place: { type: "string" },
    "dry-run": { type: "boolean", default: false },
    "no-llm": { type: "boolean", default: false },
    confidence: { type: "string", default: "0.6" },
    output: { type: "string" },
  },
});
const placeFilter = args.place;
const isDryRun = args["dry-run"];
const noLlm = args["no-llm"];
const minConfidence = Number(args.confidence);
const outputPath = args.output;

if (!GOOGLE_KEY) {
  console.error("❌  GOOGLE_PLACES_API_KEY is required.");
  process.exit(1);
}

if (!OPENAI_KEY && !noLlm) {
  console.warn("⚠️  OPENAI_API_KEY not set — running keyword-only mode (--no-llm).");
}

const effectiveOpenaiKey = noLlm ? undefined : OPENAI_KEY;

// ─── Main ─────────────────────────────────────────────────────────────────────

const places = db.select().from(placesTable).all();
const targetPlaces = placeFilter
  ? places.filter((p) => p.googlePlaceId && [p.id, p.googlePlaceId].includes(placeFilter))
  : places.filter((p) => p.googlePlaceId); // reviews can only be fetched by Google id

if (targetPlaces.length === 0) {
  console.error("❌  No matching places with a Google place id. Rows added by `discover` have one.");
  process.exit(1);
}

console.log(`\n🔍  Analyzing ${targetPlaces.length} place(s)…`);
console.log(`    LLM pass: ${effectiveOpenaiKey ? "✓ enabled (gpt-4o-mini)" : "✗ keyword-only"}`);
console.log(`    Confidence threshold: ${minConfidence}\n`);

const allAnalyses: PlaceAnalysis[] = [];

for (const place of targetPlaces) {
  console.log(`\n📍  ${place.name} (${place.googlePlaceId})`);

  // 1. Fetch reviews
  let rawReviews: RawReview[];
  try {
    rawReviews = toRawReviews(await placeDetails(GOOGLE_KEY, place.googlePlaceId!));
    console.log(`   ${rawReviews.length} reviews fetched`);
  } catch (err) {
    console.warn(`   ⚠️  Failed to fetch reviews: ${err}`);
    continue;
  }

  if (rawReviews.length === 0) {
    console.log("   No reviews — skipping.");
    continue;
  }

  // Filter out reviews with no text (ratings-only)
  const textReviews = rawReviews.filter((r) => r.text.trim().length > 10);
  console.log(`   ${textReviews.length} reviews with text`);

  // 2. Extract signals
  const reviewSignals = await batchExtractSignals(
    textReviews,
    place.id,
    effectiveOpenaiKey,
    5
  );

  const signalCount = reviewSignals.reduce((n, rs) => n + rs.signals.length, 0);
  console.log(`   ${signalCount} signals extracted`);

  // 3. Aggregate
  const dimensionScores = aggregateSignals(reviewSignals);

  // 4. Trends + popularity
  const trends = analyzeTrends(reviewSignals);
  const popularity = computePopularity(reviewSignals);
  const trending = trendingScore(popularity);

  // 5. Suggested updates
  const suggestedUpdates = scoresToWfcUpdates(dimensionScores, minConfidence);
  const updateCount = Object.keys(suggestedUpdates).length;

  console.log(`   ${dimensionScores.length} dimension scores | ${updateCount} suggested updates`);
  console.log(`   Trending score: ${trending}/100 | Momentum: ${popularity.momentumRatio}×`);

  if (updateCount > 0) {
    console.log("   Suggested updates:");
    for (const [field, value] of Object.entries(suggestedUpdates)) {
      console.log(`     ${field}: ${JSON.stringify(value)}`);
    }
  }

  // Top dimension scores
  console.log("   Top signals:");
  for (const score of dimensionScores.slice(0, 5)) {
    const pct = Math.round(score.confidence * 100);
    console.log(
      `     ${score.dimension.padEnd(20)} → ${String(score.inferredValue).padEnd(12)} (${pct}% conf, ${score.mentionCount} mentions)`
    );
  }

  allAnalyses.push({
    placeId: place.id,
    analyzedAt: new Date().toISOString(),
    reviewCount: textReviews.length,
    dimensionScores,
    trends,
    popularity,
    suggestedUpdates,
  });
}

// ─── Trending leaderboard ─────────────────────────────────────────────────────

console.log("\n\n📊  Trending leaderboard");
console.log("─".repeat(60));

const ranked = allAnalyses
  .map((a) => ({
    placeId: a.placeId,
    name: places.find((p) => p.id === a.placeId)?.name ?? a.placeId,
    score: trendingScore(a.popularity),
    velocity: a.popularity.recentVelocity,
    rating: a.popularity.recentAvgRating,
    delta: a.popularity.ratingDelta,
    reviews: a.reviewCount,
  }))
  .sort((a, b) => b.score - a.score);

for (const [i, r] of ranked.entries()) {
  const trend = r.delta > 0.1 ? "↑" : r.delta < -0.1 ? "↓" : "→";
  console.log(
    `  ${String(i + 1).padStart(2)}. ${r.name.slice(0, 35).padEnd(36)} ${String(r.score).padStart(3)}/100  ${trend}  ★${r.rating}  ${r.velocity.toFixed(1)} rev/mo`
  );
}

// ─── Optional JSON output ─────────────────────────────────────────────────────

if (outputPath) {
  const dest = resolve(outputPath);
  writeFileSync(dest, JSON.stringify(allAnalyses, null, 2), "utf-8");
  console.log(`\n💾  Full analysis written to ${dest}`);
}

if (isDryRun) {
  console.log("\n🏃  Dry run — no changes written.");
} else if (allAnalyses.some((a) => Object.keys(a.suggestedUpdates).length > 0)) {
  console.log("\n📝  Suggestions are not applied automatically. Edit rows with `bun run db:studio`.");
}

console.log("\n✅  Done.\n");
