/**
 * scripts/lib/score-reviews.ts
 *
 * Reviews in, verdict out: the keyword pipeline end to end, with no network.
 * Used by the sample data and by the "Try it" page in the browser.
 */

import type { RawReview, ReviewSignals } from "../../src/types/review";
import { aggregateSignals } from "./aggregator";
import type { PlaceAmenities } from "./places-api";
import { batchExtractSignals } from "./signal-extractor";
import { scoreWfc, type WfcVerdict } from "./wfc-score";

export async function scoreReviews(
  reviews: RawReview[],
  amenities?: PlaceAmenities
): Promise<{ signals: ReviewSignals[]; verdict: WfcVerdict }> {
  const signals = await batchExtractSignals(reviews, "sample");
  const verdict = scoreWfc(aggregateSignals(signals), { amenities, prayerRoom: { nearbyRadiusMeters: 250 } });
  return { signals, verdict };
}
