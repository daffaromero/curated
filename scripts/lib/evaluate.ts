/**
 * scripts/lib/evaluate.ts
 *
 * Compares what an extractor heard in a review with what a person heard.
 * Pure functions, shared by the labelling page and `bun run eval`.
 */

import type { WfcSignal } from "../../src/types/review";

/** What a labeller can answer. Anything left unanswered means "not mentioned". */
export const LABEL_OPTIONS = {
  wifi_speed: ["fast", "moderate", "slow"],
  plugs: ["ample", "limited", "none"],
  noise: ["quiet", "moderate", "loud"],
  seating_capacity: ["large", "medium", "small"],
  prayer_room: ["true", "false"],
  time_limit: ["true", "false"],
  food: ["good", "available", "poor"],
  parking: ["free", "paid", "none"],
} as const;

export type LabelDimension = keyof typeof LABEL_OPTIONS;
export type Labels = Partial<Record<LabelDimension, string>>;

export interface LabelledReview {
  id: string;
  text: string;
  labels: Labels;
}

export interface Tally {
  /** Heard the right thing. */
  correct: number;
  /** Mentioned in the review, but the extractor heard something else. */
  wrong: number;
  /** Mentioned in the review, but the extractor heard nothing. */
  missed: number;
  /** Not in the review, but the extractor heard it anyway. */
  invented: number;
}

export const LABEL_DIMENSIONS = Object.keys(LABEL_OPTIONS) as LabelDimension[];

/** "small" and "basement" describe a prayer room that exists. */
function normalise(signal: Pick<WfcSignal, "dimension" | "value">): string {
  if (signal.dimension === "prayer_room" && ["small", "basement", "staff_only"].includes(signal.value)) return "true";
  return signal.value;
}

/** Contradictory answers for one dimension count as wrong, even if one is right. */
export function tallyReview(
  labels: Labels,
  signals: Array<Pick<WfcSignal, "dimension" | "value">>,
  tallies: Record<LabelDimension, Tally>
): void {
  for (const dimension of LABEL_DIMENSIONS) {
    const heard = new Set(signals.filter((s) => s.dimension === dimension).map(normalise));
    const truth = labels[dimension];
    const tally = tallies[dimension];

    if (truth === undefined) {
      if (heard.size > 0) tally.invented++;
    } else if (heard.size === 0) {
      tally.missed++;
    } else if (heard.size === 1 && heard.has(truth)) {
      tally.correct++;
    } else {
      tally.wrong++;
    }
  }
}

export function emptyTallies(): Record<LabelDimension, Tally> {
  return Object.fromEntries(
    LABEL_DIMENSIONS.map((d) => [d, { correct: 0, wrong: 0, missed: 0, invented: 0 }])
  ) as Record<LabelDimension, Tally>;
}

/** Of what the extractor reported, how much was right. */
export const precision = (t: Tally) => ratio(t.correct, t.correct + t.wrong + t.invented);
/** Of what the reviews said, how much was reported correctly. */
export const recall = (t: Tally) => ratio(t.correct, t.correct + t.wrong + t.missed);

const ratio = (part: number, whole: number): number | null => (whole === 0 ? null : part / whole);

export function sumTallies(tallies: Tally[]): Tally {
  return tallies.reduce(
    (sum, t) => ({
      correct: sum.correct + t.correct,
      wrong: sum.wrong + t.wrong,
      missed: sum.missed + t.missed,
      invented: sum.invented + t.invented,
    }),
    { correct: 0, wrong: 0, missed: 0, invented: 0 }
  );
}

/** Validate a labels file; it may have been edited or exported by hand. */
export function parseLabelFile(json: string): LabelledReview[] {
  const data: unknown = JSON.parse(json);
  if (!Array.isArray(data)) throw new Error("Expected a list of labelled reviews.");

  return data.map((item, i) => {
    const { id, text, labels } = (item ?? {}) as Partial<LabelledReview>;
    if (typeof id !== "string" || typeof text !== "string" || typeof labels !== "object" || labels === null) {
      throw new Error(`Review ${i + 1} is missing its id, text or labels.`);
    }
    for (const [dimension, value] of Object.entries(labels)) {
      const options: readonly string[] | undefined = LABEL_OPTIONS[dimension as LabelDimension];
      if (!options?.includes(value)) throw new Error(`Review ${i + 1} has an unknown label: ${dimension}=${value}.`);
    }
    return { id, text, labels };
  });
}
