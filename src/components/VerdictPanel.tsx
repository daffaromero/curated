import type { WfcVerdict } from "../../scripts/lib/wfc-score";
import { toneColor, valueLabel } from "@/lib/utils";

/** The score, how much of the rubric backs it, and the quotes behind it. */
export function VerdictPanel({ verdict }: { verdict: WfcVerdict }) {
  const unknown = verdict.label === "unknown";
  const coverage = Math.round(verdict.coverage * 100);

  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-3 flex-wrap">
        <span className="text-3xl font-bold" style={{ color: toneColor(verdict.label) }}>
          {unknown ? "Unknown" : `${verdict.score}/100`}
        </span>
        <span className="text-sm text-muted-foreground">
          {unknown
            ? `Only ${coverage}% of the rubric has evidence. Below 35% we don't call it.`
            : `${valueLabel(verdict.label)}, based on the ${coverage}% of the rubric that has evidence`}
        </span>
      </div>

      <ul className="space-y-2">
        {verdict.dimensions.map((d) => (
          <li key={d.dimension} className="text-sm">
            <span className="font-medium text-foreground">{d.label}: {verdictValue(d.value)}</span>{" "}
            <span className="text-muted-foreground tabular-nums">({d.points}/{d.maxPoints} points)</span>
            {d.evidence[0] && <span className="block text-muted-foreground">“{d.evidence[0]}”</span>}
          </li>
        ))}
        {verdict.prayerRoom.status !== "unknown" && (
          <li className="text-sm">
            <span className="font-medium text-foreground">Prayer room: {verdict.prayerRoom.status}</span>{" "}
            <span className="text-muted-foreground">(not scored)</span>
            {verdict.prayerRoom.evidence[0] && (
              <span className="block text-muted-foreground">“{verdict.prayerRoom.evidence[0]}”</span>
            )}
          </li>
        )}
      </ul>

      {verdict.reasons.filter((r) => r.startsWith("no evidence")).map((r) => (
        <p key={r} className="text-sm text-muted-foreground">{valueLabel(r)}. Left out of the score.</p>
      ))}
    </div>
  );
}

const verdictValue = (value: string) => ({ true: "yes", false: "no" })[value] ?? value;
