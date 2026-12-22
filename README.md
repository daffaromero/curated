# Curated

Finds cafes you can work from in Jakarta and Yogyakarta by reading their reviews, in Indonesian and English, and scoring them on WiFi, power outlets, noise and more. When the reviews don't say enough, it answers "unknown" instead of guessing.

**[Try it live](https://daffaromero.github.io/curated/)**: add a review and watch the score change.

![Three reviews with the deciding words highlighted, next to a score of 53 and the evidence behind it](docs/scorer.png)

The demo uses made-up reviews and fictional cafes. The scoring code is the same code the real pipeline runs, in your browser.

## How a score is made

Take three reviews:

- "Wifinya kenceng, tapi colokannya cuma sedikit dan rame kalau sore."
- "Fast wifi but few outlets, and it gets noisy after work."
- "Tempatnya luas. Sayangnya tidak ada mushola."

| Dimension | Heard | Points |
|---|---|---:|
| WiFi speed | fast ("kenceng", "fast wifi") | 20 / 20 |
| Power outlets | limited ("cuma sedikit", "few outlets") | 10 / 20 |
| Noise | loud ("rame", "noisy") | 2 / 20 |
| Seating | one review ("luas"), needs two | left out |
| Food, parking, time limit | nobody said | left out |

The score is 32 of 60 possible points, so **53/100 at 60% coverage**. Coverage is the share of the 100-point rubric that has evidence.

- A dimension nobody mentions is left out. It lowers coverage, not the score.
- Under 35% coverage the label is `unknown`, whatever the score, and the cafe is not saved.
- "Tidak ada mushola" (no prayer room) is understood as an absence, not a mention. Prayer rooms are reported but not scored.

## Run it

You need [Bun](https://bun.sh) 1.1 or later. No API keys.

```bash
bun install
bun run db:seed   # six fictional cafes
bun run dev       # http://localhost:5173
```

`bun test` runs the tests, including the full discovery script against a fake Google API.

## Measuring it

Tests show the rules do what I meant. They don't show how often the rules are right about reviews I didn't write. For that:

1. Open `/label` and record what a person hears in each review. The page never shows the extractor's answer, so it can't influence yours.
2. Download the file to `eval/labels.json`.
3. Run `bun run eval` for precision and recall per dimension, or `bun run eval --errors` to see each mistake.

## Discovering real cafes

```bash
GOOGLE_PLACES_API_KEY=... bun run discover:cheap   # small dry run, nothing written
GOOGLE_PLACES_API_KEY=... OPENAI_API_KEY=... bun run discover --city yogyakarta
```

1. **Search** Google Places over a grid of 18 areas.
2. **Filter** out closed, low-rated and rarely reviewed places, and any already saved. Matching uses the Google place id, then the Maps path, then a similar name within 120 m, because the sources don't share an id.
3. **Read** up to five reviews each: keyword rules first, then optionally `gpt-4o-mini`.
4. **Score** as above, and look for a prayer room in the reviews or a mosque nearby.
5. **Save** cafes scoring at least 55, tagged `unverified`, and write a report to `reports/`.

Each run ends with the number of API requests it sent, by type, including retries and OpenAI calls. `--dry-run` makes the same API requests but writes nothing to the database. All flags are listed at the top of [`scripts/discover-cafes.ts`](scripts/discover-cafes.ts).

Other commands: `bun run analyze` reports what reviews say about saved cafes, and `bun run sync:maps` imports public Google Maps saved lists (set your own in `MAPS_LIST_IDS`).

## Limits

- Google returns at most five reviews per cafe, so scores are leads to check in person, not facts.
- Keyword rules handle direct phrasing and short negations. Sarcasm and roundabout wording need the LLM pass.
- `POST /api/sync` has no login. Don't put the API server on the public internet as it is. The public demo is a static site without it.

## Where things are

| Path | What |
|---|---|
| `scripts/lib/keywords.ts` | Indonesian and English rules, including negation |
| `scripts/lib/aggregator.ts` | Combines signals from several reviews |
| `scripts/lib/wfc-score.ts` | Rubric, coverage and labels |
| `scripts/lib/place-dedup.ts` | Recognises the same cafe across sources |
| `scripts/lib/evaluate.ts` | Compares extraction with hand-written labels |
| `scripts/discover-cafes.ts` | The discovery pipeline |
| `server/` | Hono API on Bun, SQLite through Drizzle |
| `src/` | React 19, Vite, Tailwind CSS v4 |
