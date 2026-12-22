import { expect, test } from "bun:test";
import { aggregateSignals } from "./aggregator";
import { extractSignals } from "./signal-extractor";

const review = (reviewId: string, text: string) =>
  extractSignals({ reviewId, authorName: "a", rating: 5, publishedAt: new Date().toISOString(), text }, "p");

test("one review giving two wifi opinions is one mention, below the threshold", async () => {
  const scores = aggregateSignals([await review("r1", "wifi cepat, wifi lumayan")]);
  expect(scores.find((s) => s.dimension === "wifi_speed")).toBeUndefined();
});

test("two reviews agreeing are two mentions", async () => {
  const scores = aggregateSignals([await review("r1", "wifi cepat"), await review("r2", "fast wifi")]);
  expect(scores.find((s) => s.dimension === "wifi_speed")?.mentionCount).toBe(2);
});
