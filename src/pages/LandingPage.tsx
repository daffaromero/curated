import { useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { Link } from "react-router";
import { scoreReviews } from "../../scripts/lib/score-reviews";
import { ReviewQuote } from "../components/ReviewQuote";
import { ScoreBoard } from "../components/ScoreBoard";
import { useAsync } from "@/hooks/useAsync";
import { usePlaces } from "@/hooks/usePlaces";
import { IS_DEMO } from "@/lib/api";
import { cn, DEFAULT_FILTERS } from "@/lib/utils";

const EXAMPLES = {
  "Mixed reviews": [
    "Wifinya kenceng, tapi colokannya cuma sedikit dan rame kalau sore.",
    "Fast wifi but few outlets, and it gets noisy after work.",
    "Tempatnya luas. Sayangnya tidak ada mushola.",
  ],
  "A good one": [
    "Colokan ada di setiap meja, tempatnya tenang, wifi stabil. Betah seharian!",
    "Quiet, plenty of outlets, reliable wifi. No time limit either.",
    "Ada mushola kecil di lantai bawah. Not noisy at all, even on weekends.",
  ],
  "Not enough to go on": [
    "Kopinya enak banget, barista-nya ramah.",
    "Fast wifi and great latte art.",
    "Wifi kenceng, pasti balik lagi.",
  ],
};
type ExampleName = keyof typeof EXAMPLES;

const CITIES = [
  { id: "jakarta", name: "Jakarta", bg: "bg-[var(--color-wfc-blue)]" },
  { id: "yogyakarta", name: "Yogyakarta", bg: "bg-[var(--color-wfc-green)]" },
] as const;

const MAX_REVIEWS = 12;

export function LandingPage() {
  const nextId = useRef(100);
  const [reviews, setReviews] = useState(() => fromExample("Mixed reviews"));
  const [draft, setDraft] = useState("");
  const { places, loading, error } = usePlaces(DEFAULT_FILTERS);

  const { data } = useAsync(JSON.stringify(reviews), () =>
    scoreReviews(
      reviews.map((r) => ({
        reviewId: r.id, authorName: "", rating: 4, publishedAt: new Date().toISOString(), text: r.text,
      }))
    )
  );

  function addReview(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || reviews.length >= MAX_REVIEWS) return;
    setReviews([...reviews, { id: String(nextId.current++), text }]);
    setDraft("");
  }

  return (
    <div className="min-h-svh bg-foreground text-background">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <span className="inline-flex items-center gap-1 text-xl font-black tracking-tight" style={{ fontFamily: "Geist, sans-serif" }}>
          Curated<span className="inline-block w-2.5 h-2.5 bg-[var(--color-wfc-green)]" />
        </span>
        <nav className="flex gap-5 text-sm font-medium text-background/80">
          <Link to="/browse" className="hover:text-background transition-colors">Browse cafes</Link>
          <a href="https://github.com/daffaromero/curated" className="hover:text-background transition-colors">GitHub</a>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-16">
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-none">Can you work from this cafe?</h1>
        <p className="mt-4 max-w-2xl text-lg text-background/75">
          Curated reads cafe reviews in Indonesian and English and scores only what somebody actually said.
          If they didn't say enough, it tells you that instead.
        </p>

        <div className="mt-10 grid lg:grid-cols-[1.35fr_1fr] gap-10 lg:gap-14 items-start">
          <section aria-label="Reviews">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(EXAMPLES) as ExampleName[]).map((name) => {
                const active = reviews.map((r) => r.text).join() === EXAMPLES[name].join();
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setReviews(fromExample(name))}
                    className={cn(
                      "px-3 py-2 text-sm font-semibold border transition-colors",
                      active ? "bg-background text-foreground border-background" : "border-background/30 text-background/80 hover:border-background/70"
                    )}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            <ul className="mt-4 divide-y divide-background/15 border-b border-background/15">
              {reviews.map((review) => (
                <li key={review.id} className="flex items-start gap-3 py-4">
                  <div className="flex-1 min-w-0 space-y-1.5 break-words">
                    <ReviewQuote
                      text={review.text}
                      signals={data?.signals.find((s) => s.reviewId === review.id)?.signals ?? []}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove review: ${review.text.slice(0, 40)}`}
                    onClick={() => setReviews(reviews.filter((r) => r.id !== review.id))}
                    className="p-2 -mr-2 text-background/60 hover:text-background transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>

            <form onSubmit={addReview} className="mt-4 flex gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={500}
                aria-label="Add a review"
                placeholder="Add a review, e.g. wifi lemot, no outlets"
                className="flex-1 min-w-0 bg-background/10 border border-background/30 px-3 py-2.5 text-background placeholder:text-background/60"
              />
              <button
                type="submit"
                disabled={reviews.length >= MAX_REVIEWS}
                className="px-4 py-2.5 font-semibold bg-background text-foreground hover:opacity-85 transition-opacity disabled:opacity-50"
              >
                Add
              </button>
            </form>
            <p className="mt-3 text-sm text-background/60">
              The example reviews are made up. The scoring is the project's real code, running in your browser.
            </p>
          </section>

          <section aria-label="Score" aria-live="polite" className="lg:sticky lg:top-8">
            {data && <ScoreBoard verdict={data.verdict} signals={data.signals} />}
          </section>
        </div>
      </main>

      <nav aria-label="Browse by city" className="grid grid-cols-2">
        {CITIES.map((city) => (
          <Link key={city.id} to={`/browse?city=${city.id}`} className={`${city.bg} group p-5 sm:p-8 hover:brightness-110 transition`}>
            <span className="flex items-center justify-between gap-2 text-white text-2xl sm:text-3xl font-black tracking-tight">
              {city.name}
              <ArrowRight className="w-5 h-5 flex-shrink-0 group-hover:translate-x-1 transition-transform motion-reduce:transition-none" />
            </span>
            <span className="text-white/85 text-sm">
              {loading || error ? "Browse cafes" : `${places.filter((p) => p.city === city.id).length} ${IS_DEMO ? "fictional " : ""}cafes`}
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function fromExample(name: ExampleName) {
  return EXAMPLES[name].map((text, i) => ({ id: String(i), text }));
}
