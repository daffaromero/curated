import { normalizeText } from "../../scripts/lib/keywords";
import { RUBRIC_DIMENSIONS } from "../../scripts/lib/wfc-score";
import { hasTone, toneColor } from "@/lib/utils";
import type { Sentiment, WfcSignal } from "../types/review";

const SENTIMENT_COLOR: Record<Sentiment, string> = {
  positive: "var(--color-wfc-green)",
  neutral: "var(--color-wfc-amber)",
  negative: "var(--color-wfc-red)",
};

const LABELS: Partial<Record<WfcSignal["dimension"], string>> = {
  ...Object.fromEntries(RUBRIC_DIMENSIONS.map((d) => [d.dimension, d.label])),
  prayer_room: "Prayer room",
  crowdedness: "Crowds",
  price: "Price",
};

/** Same colours as the score bar where the value has one. */
const markColor = ({ value, sentiment }: WfcSignal) => (hasTone(value) ? toneColor(value) : SENTIMENT_COLOR[sentiment]);

/** "WiFi speed: fast", in English whatever language the review was in. */
function describe({ dimension, value }: WfcSignal): string {
  return `${LABELS[dimension]}: ${{ true: "yes", false: "no" }[value] ?? value}`;
}

/** A review with the words that mattered marked, and what they were taken to mean. */
export function ReviewQuote({ text, signals }: { text: string; signals: WfcSignal[] }) {
  const normalized = normalizeText(text);
  const spans = signals.flatMap((s) => (s.span ? [{ start: s.span[0], end: s.span[1], color: markColor(s) }] : []));
  spans.sort((a, b) => a.start - b.start || b.end - a.end);

  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const { start, end, color } of spans) {
    if (start < at) continue; // two rules matched the same words
    parts.push(normalized.slice(at, start));
    parts.push(
      <mark key={start} className="px-1 text-white" style={{ backgroundColor: color }}>
        {normalized.slice(start, end)}
      </mark>
    );
    at = end;
  }
  parts.push(normalized.slice(at));

  return (
    <>
      <p className="text-lg leading-relaxed text-background">{parts}</p>
      <p className="text-sm text-background/65">
        {signals.length > 0 ? signals.map(describe).join(" · ") : "Nothing here about working from the cafe"}
      </p>
    </>
  );
}
