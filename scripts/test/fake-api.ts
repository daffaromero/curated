/**
 * Preloaded by discover.test.ts in place of Google and OpenAI. Counts every
 * request that would have left the machine and prints the total on exit.
 *
 * FAKE_FAIL_FIRST=1 answers the first request with a 503 to force a retry.
 */

const sent: Record<string, number> = {};
let failNext = process.env.FAKE_FAIL_FIRST === "1";

const cafe = (id: string, name: string, lat: number, lng: number) => ({
  id,
  displayName: { text: name },
  location: { latitude: lat, longitude: lng },
  rating: 4.6,
  userRatingCount: 300,
  businessStatus: "OPERATIONAL",
  primaryType: "cafe",
  types: ["cafe"],
});

const CAFES = [
  cafe("good-1", "Zebra Kopi", -7.78, 110.37),
  cafe("good-2", "Zebra Coffee", -7.78, 110.37001), // the same cafe, listed twice
  cafe("thin", "Thin Evidence", -7.79, 110.38),
];

const review = (id: string, text: string) => ({
  name: id,
  rating: 5,
  originalText: { text, languageCode: "id" },
  publishTime: new Date().toISOString(),
});

const REVIEWS: Record<string, unknown[]> = {
  good: [
    review("g1", "wifi kenceng, colokan banyak, tempatnya tenang"),
    review("g2", "fast wifi, plenty of outlets, quiet place"),
  ],
  thin: [review("t1", "wifi kenceng banget"), review("t2", "the wifi is fast")],
};

const LLM_REPLY = JSON.stringify({
  overallSentiment: "positive",
  signals: [{ dimension: "prayer_room", value: true, sentiment: "positive", confidence: "high", evidence: "x" }],
});

function respond(kind: string, url: string, body: string): Response {
  if (kind === "openai") return Response.json({ choices: [{ message: { content: LLM_REPLY } }] });
  if (kind === "searchNearby") return Response.json({ places: [] });
  if (kind === "searchText") {
    return Response.json({ places: JSON.parse(body).textQuery === "mushola" ? [] : CAFES });
  }
  const id = url.match(/places\/([^?]+)/)![1];
  return Response.json({
    ...CAFES.find((c) => c.id === id),
    photos: [{ name: `places/${id}/photos/p1` }],
    reviews: REVIEWS[id.split("-")[0]],
  });
}

globalThis.fetch = (async (input: unknown, init?: { body?: string }) => {
  const url = String(input);
  const kind = url.includes("openai") ? "openai"
    : url.includes(":searchText") ? "searchText"
    : url.includes(":searchNearby") ? "searchNearby"
    : "placeDetails";
  sent[kind] = (sent[kind] ?? 0) + 1;
  if (failNext) {
    failNext = false;
    return new Response("{}", { status: 503 });
  }
  return respond(kind, url, init?.body ?? "{}");
}) as typeof fetch;

process.on("exit", () => console.log(`SENT ${JSON.stringify(sent)}`));
