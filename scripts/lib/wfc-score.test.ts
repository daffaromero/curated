import { expect, test } from "bun:test";
import type { DimensionScore } from "../../src/types/review";
import { scoreWfc, verdictToColumns } from "./wfc-score";

const seen = (dimension: DimensionScore["dimension"], inferredValue: string, confidence = 0.9): DimensionScore => ({
  dimension, inferredValue, confidence, mentionCount: 2, topEvidence: ["x"],
  sentimentBreakdown: { positive: 2, neutral: 0, negative: 0 },
});
const score = (...dims: DimensionScore[]) => scoreWfc(dims, { prayerRoom: { nearbyRadiusMeters: 250 } });

test("only dimensions with evidence count towards the score", () => {
  const v = score(seen("wifi_speed", "fast"), seen("plugs", "limited"));
  expect(v.score).toBe(75); // (20 + 10) / (20 + 20)
  expect(v.coverage).toBe(0.4);
});

test("evidence below the confidence threshold does not count", () => {
  expect(score(seen("wifi_speed", "fast", 0.4)).coverage).toBe(0);
});

test("under 35% coverage is unknown, 35% is not", () => {
  expect(score(seen("wifi_speed", "fast"), seen("wifi_available", "true"))).toMatchObject({ coverage: 0.3, label: "unknown" });
  expect(score(seen("wifi_speed", "fast"), seen("seating_capacity", "large"), seen("food", "good"))).toMatchObject({ coverage: 0.35, label: "great" });
});

test("columns without evidence are null, not defaults", () => {
  const { verdict, ...columns } = verdictToColumns(score());
  expect(Object.values(columns).every((c) => c === null)).toBe(true);
  expect(JSON.parse(verdict).label).toBe("unknown");
});
