import { minMentionsFor } from "../../scripts/lib/aggregator";
import { MIN_COVERAGE, RUBRIC_DIMENSIONS, type WfcVerdict } from "../../scripts/lib/wfc-score";
import type { ReviewSignals } from "../types/review";
import { toneColor, valueLabel } from "@/lib/utils";

/**
 * The 100-point rubric as one bar. Evidence fills it from the left, so its
 * length is the coverage and its colour is how well the cafe did.
 */
export function ScoreBoard({ verdict, signals }: { verdict: WfcVerdict; signals: ReviewSignals[] }) {
  const unknown = verdict.label === "unknown";
  const coverage = Math.round(verdict.coverage * 100);
  const needed = Math.round(MIN_COVERAGE * 100);

  const speedScored = verdict.dimensions.some((v) => v.dimension === "wifi_speed");
  const rows = RUBRIC_DIMENSIONS.map((d) => ({
    ...d,
    scored: verdict.dimensions.find((v) => v.dimension === d.dimension),
    heard: signals.filter((r) => r.signals.some((s) => s.dimension === d.dimension)).length,
  })).sort((a, b) => Number(!!b.scored) - Number(!!a.scored));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-6xl sm:text-7xl font-black tracking-tight leading-none tabular-nums text-background">
          {unknown ? "Unknown" : verdict.score}
          {!unknown && <span className="text-2xl font-semibold text-background/60"> / 100</span>}
        </p>
        <p className="mt-3 text-background/75">
          {unknown
            ? `These reviews cover ${coverage}% of what matters. Below ${needed}%, there is no score.`
            : `${valueLabel(verdict.label)}, from the ${coverage}% of the rubric somebody talked about.`}
        </p>
      </div>

      <div className="relative pb-6" role="img" aria-label={`${coverage}% of the rubric has evidence; ${needed}% is needed for a score`}>
        <div className="flex h-10 bg-background/10">
          {rows.map(({ dimension, weight, scored }) => (
            <div
              key={dimension}
              className="border-r-2 border-foreground transition-[background-color] duration-300 motion-reduce:transition-none"
              style={{ width: `${weight}%`, backgroundColor: scored && fractionColor(scored.points / scored.maxPoints) }}
            />
          ))}
        </div>
        <div className="absolute top-0 h-12 border-l-2 border-background" style={{ left: `${needed}%` }} />
        <span className="absolute bottom-0 text-xs text-background/75 -translate-x-1/2" style={{ left: `${needed}%` }}>
          {needed}% needed
        </span>
      </div>

      <dl className="divide-y divide-background/15 border-y border-background/15">
        {rows.map(({ dimension, label, weight, scored, heard }) => (
          <div key={dimension} className="flex justify-between gap-4 py-2 text-sm">
            <dt className={scored ? "text-background" : "text-background/60"}>{label}</dt>
            <dd className={scored ? "text-background tabular-nums" : "text-background/60"}>
              {scored
                ? `${{ true: "yes", false: "no" }[scored.value] ?? scored.value}, ${scored.points} of ${weight}`
                : dimension === "wifi_available" && speedScored
                  ? "counted under speed"
                  : heard > 0 && heard < minMentionsFor(dimension)
                  ? "one review, needs two"
                  : heard > 0 ? "reviews disagree" : "nobody said"}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 py-2 text-sm">
          <dt className="text-background/60">Prayer room (not scored)</dt>
          <dd className="text-background/75">
            {{ onsite: "yes", nearby: "nearby", absent: "no", unknown: "nobody said" }[verdict.prayerRoom.status]}
          </dd>
        </div>
      </dl>
    </div>
  );
}

const fractionColor = (fraction: number) =>
  toneColor(fraction >= 0.75 ? "great" : fraction >= 0.45 ? "maybe" : "poor");
