#!/usr/bin/env bun
/**
 * scripts/evaluate.ts
 *
 * How often is the extraction right? Compares it with hand-labelled reviews
 * exported from the /label page.
 *
 *   bun run eval                      reads eval/labels.json
 *   bun run eval path/to/labels.json
 *   bun run eval --errors             also list every review it got wrong
 *
 * The labels file holds other people's review text, so eval/ is gitignored.
 * Publish the numbers, not the file.
 */

import { existsSync, readFileSync } from "fs";
import {
  emptyTallies, LABEL_DIMENSIONS, parseLabelFile, precision, recall, sumTallies, tallyReview, type Tally,
} from "./lib/evaluate";
import { matchRules } from "./lib/keywords";

const args = process.argv.slice(2);
const showErrors = args.includes("--errors");
const path = args.find((a) => !a.startsWith("--")) ?? "eval/labels.json";

if (!existsSync(path)) {
  console.error(`❌  ${path} not found. Label some reviews at /label, download the file, and put it there.`);
  process.exit(1);
}

const reviews = parseLabelFile(readFileSync(path, "utf-8"));
const tallies = emptyTallies();

for (const review of reviews) {
  const signals = matchRules(review.text);
  const own = emptyTallies();
  tallyReview(review.labels, signals, own);
  tallyReview(review.labels, signals, tallies);

  if (!showErrors) continue;
  const bad = LABEL_DIMENSIONS.filter((d) => own[d].wrong + own[d].missed + own[d].invented > 0);
  if (bad.length === 0) continue;
  console.log(`\n"${review.text}"`);
  for (const d of bad) {
    const heard = signals.filter((s) => s.dimension === d).map((s) => s.value).join(" + ") || "nothing";
    console.log(`   ${d}: heard ${heard}, should be ${review.labels[d] ?? "nothing"}`);
  }
}

const percent = (n: number | null) => (n === null ? "-" : `${Math.round(n * 100)}%`).padStart(9);
const line = (name: string, t: Tally) =>
  `${name.padEnd(18)}${percent(precision(t))}${percent(recall(t))}` +
  [t.correct, t.wrong, t.missed, t.invented].map((n) => String(n).padStart(9)).join("");

console.log(`\nKeyword rules on ${reviews.length} labelled reviews\n`);
console.log(`${"".padEnd(18)}${["precision", "recall", "correct", "wrong", "missed", "invented"].map((h) => h.padStart(9)).join("")}`);
for (const d of LABEL_DIMENSIONS) console.log(line(d, tallies[d]));
console.log(line("all", sumTallies(Object.values(tallies))));
if (reviews.length < 100) console.log(`\nOnly ${reviews.length} reviews: treat these numbers as a rough guide.`);
console.log("");
