import { useState } from "react";
import { scoreReviews } from "../../scripts/lib/score-reviews";
import { VerdictPanel } from "../components/VerdictPanel";
import { useAsync } from "../hooks/useAsync";

const EXAMPLES = {
  Mixed: "Wifinya kenceng, tapi colokannya cuma sedikit dan rame\nFast wifi but few outlets, and it gets noisy\nTidak ada mushola",
  "Bad for work": "Wifi lemot, colokan susah dicari, berisik banget\nSlow wifi, not enough outlets, really noisy",
  "Too little evidence": "Wifi kenceng banget!\nGreat latte art and fast wifi",
};

export function TryPage() {
  const [text, setText] = useState(EXAMPLES.Mixed);
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 20);

  const { data } = useAsync(lines.join("\n"), () =>
    scoreReviews(
      lines.map((line, i) => ({
        reviewId: String(i), authorName: "You", rating: 4, publishedAt: new Date().toISOString(), text: line,
      }))
    )
  );

  return (
    <div className="bg-background min-h-screen">
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Try the scorer</h1>
          <p className="text-muted-foreground max-w-2xl">
            Paste cafe reviews in Indonesian or English, one per line. This runs the project's real keyword
            extraction and scoring code in your browser; nothing is sent anywhere.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.entries(EXAMPLES).map(([name, example]) => (
            <button
              key={name}
              type="button"
              onClick={() => setText(example)}
              className="px-3 py-1.5 text-sm font-medium border border-border hover:border-foreground/40 transition-colors"
            >
              {name}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6 items-start">
          <div className="space-y-4">
            <label htmlFor="reviews" className="block text-sm font-semibold">Reviews</label>
            <textarea
              id="reviews"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              maxLength={4000}
              className="w-full border border-border p-3 text-sm bg-background"
            />
            <p className="text-sm text-muted-foreground">
              WiFi speed, plugs, noise, seating, food and parking need two reviews that mention them before they count.
            </p>
          </div>

          <div className="space-y-5 border border-border p-5" aria-live="polite">
            {data && <VerdictPanel verdict={data.verdict} />}
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold">What each review said</h2>
          <ul className="space-y-3">
            {data?.signals.map((review, i) => (
              <li key={review.reviewId} className="text-sm">
                <span className="block text-muted-foreground">“{lines[i]}”</span>
                <span className="font-medium">
                  {review.signals.map((s) => `${s.dimension.replaceAll("_", " ")}: ${s.value}`).join(" · ") || "Nothing about working here"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
