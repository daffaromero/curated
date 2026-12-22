/**
 * scripts/lib/keywords.ts
 *
 * Bilingual (Indonesian + English) keyword rules for extracting WFC signals
 * from cafe reviews. Each rule maps a regex to a WfcSignal dimension and value.
 *
 * Rules run against one lowercased clause at a time (see matchRules), so
 * "wifi kenceng, tidak ada colokan" cannot leak a negation across the comma.
 *
 * Negation: "tidak ada mushola" and "no prayer room" contain the same keywords
 * as their positive forms. When a match is negated, the rule reports
 * `whenNegated` instead, or nothing if it has none. Rules whose pattern already
 * spells out the negation ("no wifi") set `ownNegation` to opt out.
 */

import type { WfcSignal, Sentiment } from "../../src/types/review";

export interface KeywordRule {
  dimension: WfcSignal["dimension"];
  value: string;
  sentiment: Sentiment;
  /** Applied to one lowercased clause */
  pattern: RegExp;
  /** What a negated match means. Omit to drop negated matches. */
  whenNegated?: { value: string; sentiment: Sentiment };
  /** The pattern itself describes an absence, so skip the negation check. */
  ownNegation?: boolean;
  /** Tested on the whole review: if it matches, the rule is ignored. */
  unless?: RegExp;
}

export interface RuleMatch {
  dimension: WfcSignal["dimension"];
  value: string;
  sentiment: Sentiment;
  evidence: string;
  /** Where the words are, including any negation: [start, end) */
  span: [number, number];
}

// ─── Shared vocabulary ────────────────────────────────────────────────────────

// Indonesian nouns take the suffix "-nya" ("wifinya", "colokannya").
const WIFI = String.raw`(?:wi-?fi|wi fi|internet|inet|jaringan|koneksi|connection)(?:nya)?`;
const PLUG = String.raw`(?:colokan|stop.?kontak|colok|(?:power |wall |electrical )?(?:outlet|socket|plug)s?|power (?:point|strip)s?|charging (?:point|spot|station)s?)(?:nya)?`;
const PRAYER = String.raw`(?:mush?oll?a|mushalla|mushola|musala|surau|prayer.?(?:room|space|area)|tempat (?:ibadah|sh?olat|salat))(?:nya)?`;
const PARKING = String.raw`(?:parkir(?:an)?|lahan parkir)(?:nya)?`;
const FOOD = String.raw`(?:makanan|food|meals?)(?:nya)?`;
const NONE = String.raw`(?:tidak ada|tdk ada|ga ada|gak ada|nggak ada|enggak ada|ngga ada|tak ada|belum ada|tidak punya|ga punya|gak punya|tanpa|no|without|zero)`;

/** Up to three filler words between a noun and its adjective. */
const GAP = String.raw`(?:\s+\S+){0,3}?\s+`;
/** Stops "wifi and good coffee" from reading as good wifi. */
const NOT_OTHER_NOUN = String.raw`(?!\s+(?:coffee|kopi|food|place|vibe|vibes|atmosphere|ambience|ambiance|service|music|view|drinks?))`;

const re = (source: string) => new RegExp(String.raw`\b(?:${source})\b`, "i");

// ─── Rules ────────────────────────────────────────────────────────────────────

const WIFI_FAST = "kenceng|kencang|cepet|cepat|ngebut|lancar|stabil|fast|speedy|quick|good|great|excellent|stable|reliable|strong";
const WIFI_SLOW = "lemot|lelet|lambat|lola|putus.putus|mati|slow|bad|poor|terrible|weak|unstable|unreliable|spotty|patchy";
const WIFI_OK = "lumayan|cukup|ok|oke|okay|biasa|average|decent|moderate";

const WIFI_RULES: KeywordRule[] = [
  {
    dimension: "wifi_speed", value: "fast", sentiment: "positive",
    pattern: re(`${WIFI}${GAP}(?:${WIFI_FAST})${NOT_OTHER_NOUN}|(?:${WIFI_FAST})\\s+(?:(?:and|dan|&)\\s+\\S+\\s+)?${WIFI}`),
    whenNegated: { value: "slow", sentiment: "negative" },
  },
  {
    dimension: "wifi_speed", value: "slow", sentiment: "negative",
    pattern: re(`${WIFI}${GAP}(?:${WIFI_SLOW})${NOT_OTHER_NOUN}|(?:${WIFI_SLOW})\\s+${WIFI}`),
    whenNegated: { value: "moderate", sentiment: "neutral" },
  },
  {
    dimension: "wifi_speed", value: "moderate", sentiment: "neutral",
    pattern: re(`${WIFI}${GAP}(?:${WIFI_OK})|(?:decent|average|okay|ok) ${WIFI}`),
    whenNegated: { value: "slow", sentiment: "negative" },
  },
  {
    dimension: "wifi_available", value: "true", sentiment: "positive",
    pattern: re(`(?:ada|tersedia|free|gratis|has|have) ${WIFI}|${WIFI} (?:gratis|tersedia|available|is available)`),
    whenNegated: { value: "false", sentiment: "negative" },
  },
  {
    dimension: "wifi_available", value: "false", sentiment: "negative", ownNegation: true,
    pattern: re(`${NONE} (?:free )?${WIFI}(?! password)|${WIFI} ${NONE}|${WIFI} (?:is )?(?:not available|unavailable)`),
  },
];

const PLUGS_RULES: KeywordRule[] = [
  {
    dimension: "plugs", value: "ample", sentiment: "positive",
    pattern: re(
      `(?:banyak|plenty(?: of)?|lots of|a lot of|many|ample|enough|sufficient|cukup)(?:\\s+\\S+){0,2}?\\s+${PLUG}` +
      `|${PLUG}${GAP}(?:banyak|plenty|lots|ample|tersedia|available|everywhere|di ?mana.?mana)` +
      `|${PLUG} (?:ada |available )?(?:at|on|by|di|near) (?:every|each|setiap|tiap)`
    ),
    whenNegated: { value: "limited", sentiment: "negative" },
  },
  {
    dimension: "plugs", value: "limited", sentiment: "negative",
    pattern: re(
      `${PLUG}${GAP}(?:limited|dikit|sedikit|susah|kurang|rebutan|jarang|terbatas|scarce|few|hard to find)` +
      `|(?:susah|sulit|rebutan|cari.cari|sedikit|limited|few|hardly any|barely any|hard to find|scarce)(?:\\s+\\S+){0,2}?\\s+${PLUG}`
    ),
    whenNegated: { value: "ample", sentiment: "positive" },
  },
  {
    dimension: "plugs", value: "none", sentiment: "negative", ownNegation: true,
    pattern: re(`${NONE} (?:satu(?:pun)? |any |power )?${PLUG}|${PLUG} ${NONE}|(?:don't|doesn't|didn't) have (?:any )?${PLUG}`),
  },
];

const NOISE_RULES: KeywordRule[] = [
  {
    dimension: "noise", value: "quiet", sentiment: "positive",
    pattern: re("sepi|tenang|kondusif|hening|senyap|quiet|peaceful|calm|tranquil|nyaman buat (?:kerja|wfc|nugas)"),
    whenNegated: { value: "loud", sentiment: "negative" },
  },
  {
    dimension: "noise", value: "moderate", sentiment: "neutral", ownNegation: true,
    pattern: re(
      "lumayan (?:ramai|rame|sepi)|cukup (?:tenang|rame|ramai)|moderate noise|suasana(?:nya)? (?:oke|ok|nyaman)" +
      "|(?:not|isn't|wasn't|tidak|ga|gak|nggak|ngga) (?:too|that|terlalu|begitu) (?:loud|noisy|quiet|crowded|ramai|rame|berisik|bising)"
    ),
  },
  {
    dimension: "noise", value: "loud", sentiment: "negative",
    pattern: re("rame|ramai|berisik|ribut|bising|gaduh|noisy|loud|crowded|hectic"),
    whenNegated: { value: "quiet", sentiment: "positive" },
    // The curator already judged "rame tapi oke" to be workable.
    unless: /rame.{0,20}(tapi|but|tetap|still).{0,20}(approved|oke|ok|bagus)/i,
  },
  {
    dimension: "crowdedness", value: "crowded", sentiment: "negative",
    pattern: re("penuh|full|antri|waiting|queue|susah dapat (?:tempat|meja|kursi)|full house"),
  },
];

const SEATING_RULES: KeywordRule[] = [
  {
    dimension: "seating_capacity", value: "large", sentiment: "positive",
    pattern: re("(?<!parkir(?:an|nya)? )luas|spacious|gedung (?:besar|gede)|tempat(?:nya)? (?:luas|besar|gede|lebar)|banyak (?:meja|kursi|tempat|seat)|(?:lots|plenty) of (?:seats|seating|tables|space)"),
    whenNegated: { value: "small", sentiment: "neutral" },
  },
  {
    dimension: "seating_capacity", value: "small", sentiment: "neutral",
    pattern: re("(?:tempat(?:nya)? )?(?:kecil|sempit)|cozy|intimate|few (?:seats|tables)|limited (?:seating|seats)|tempat(?:nya)? terbatas"),
  },
  {
    dimension: "time_limit", value: "true", sentiment: "negative",
    pattern: re("batas(?:an)? (?:waktu|jam)|time.?limit|dibatasi|hanya \\d+ jam|only \\d+ hours?|max(?:imum|imal)? \\d+ (?:hours?|jam)"),
    whenNegated: { value: "false", sentiment: "positive" },
  },
];

const PRAYER_RULES: KeywordRule[] = [
  {
    dimension: "prayer_room", value: "true", sentiment: "positive",
    pattern: re(`${PRAYER}|sh?olat|salat|sajadah`),
    whenNegated: { value: "false", sentiment: "negative" },
  },
  {
    dimension: "prayer_room", value: "small", sentiment: "neutral",
    pattern: re(`${PRAYER}.{0,30}(?:kecil|sempit|xs|mini|small|tiny|1 orang|satu orang|muat \\d+ orang)`),
  },
  {
    dimension: "prayer_room", value: "basement", sentiment: "neutral",
    pattern: re(`${PRAYER}.{0,30}(?:basement|bawah|lantai (?:b|bawah|1))`),
  },
];

const PARKING_RULES: KeywordRule[] = [
  {
    dimension: "parking", value: "free", sentiment: "positive",
    pattern: re(`${PARKING} (?:gratis|free|mudah|luas|lapang|gampang|oke|banyak)|(?:free|easy|ample|plenty of) parking|parking is (?:free|easy)`),
  },
  {
    dimension: "parking", value: "paid", sentiment: "neutral",
    pattern: re(`${PARKING} (?:berbayar|bayar|valet|mahal|susah|sempit|terbatas|dikit)|(?:paid|limited) parking`),
  },
  {
    dimension: "parking", value: "none", sentiment: "negative", ownNegation: true,
    pattern: re(`${NONE} (?:${PARKING}|parking)|(?:${PARKING}|parking) ${NONE}`),
  },
];

const FOOD_RULES: KeywordRule[] = [
  {
    dimension: "food", value: "good", sentiment: "positive",
    pattern: re(`${FOOD}${GAP}(?:enak|lezat|good|great|tasty|delicious|nice|recommended|oke)|(?:good|great|tasty|delicious) food|menu(?:nya)? (?:enak|good|banyak|variatif)|makan (?:enak|kenyang)`),
    whenNegated: { value: "poor", sentiment: "negative" },
  },
  {
    dimension: "food", value: "poor", sentiment: "negative",
    pattern: re(`${FOOD}${GAP}(?:biasa|hambar|bad|mediocre|average|disappointing|bland)|(?:bad|bland|mediocre) food`),
  },
  {
    dimension: "food", value: "available", sentiment: "neutral",
    pattern: re("ada (?:makanan|food)|serves? (?:food|meals?)|menyajikan (?:makanan|menu)"),
  },
];

const PRICE_RULES: KeywordRule[] = [
  {
    dimension: "price", value: "budget", sentiment: "positive",
    pattern: re("murah|terjangkau|budget.?friendly|harga(?:nya)? (?:oke|ramah)|affordable|cheap|worth|value for money"),
    whenNegated: { value: "expensive", sentiment: "negative" },
  },
  {
    dimension: "price", value: "expensive", sentiment: "negative",
    pattern: re("mahal|expensive|pricey|overpriced|harga(?:nya)? tinggi|kantong (?:bolong|tipis)"),
    whenNegated: { value: "budget", sentiment: "positive" },
  },
];

export const ALL_RULES: KeywordRule[] = [
  ...WIFI_RULES,
  ...PLUGS_RULES,
  ...NOISE_RULES,
  ...SEATING_RULES,
  ...PRAYER_RULES,
  ...PARKING_RULES,
  ...FOOD_RULES,
  ...PRICE_RULES,
];

// ─── Matching ─────────────────────────────────────────────────────────────────

const CLAUSE_BREAK = /[,;!?\n]+|\.(?!\d)|\b(?:tapi|tetapi|namun|sedangkan|but|however|although|though|while)\b/i;

const NEGATOR = String.raw`(?:tidak|tdk|nggak|ngga|enggak|gak|ga|gk|tak|bukan|belum|kurang|tanpa|no|not|never|without|\w+n't|cannot)`;
/** Negator, then at most two words, then the match: "tidak ada [mushola]". */
const NEGATED_BEFORE = new RegExp(String.raw`\b${NEGATOR}(?:\s+(?!(?:and|dan|or|atau)\b)\S+){0,2}\s+$`, "i");
const NEGATED_INSIDE = new RegExp(String.raw`(?:^|\s)${NEGATOR}\s`, "i");
/** Absence stated after the noun: "[mushola]nya ga ada". */
const NEGATED_AFTER = new RegExp(String.raw`^\s*(?:is |are |was |juga |nya )?(?:${NEGATOR} (?:ada|tersedia|available)|unavailable)\b`, "i");
/** "not too loud" is a middle value with its own rule, not the opposite of loud. */
const SOFTENED = /\b(?:too|that|terlalu|begitu)\s+$/i;
/** Phrases that contain a negator but do not negate anything. */
const FALSE_NEGATION = /\b(?:no (?:problems?|issues?|complaints?|doubt)(?: with)?|(?:tidak|ga|gak|nggak) ada masalah(?: dengan)?|not only|(?:tidak|ga|gak|nggak) (?:hanya|cuma))\b/gi;

/** Straight quotes and single spaces, so rules and spans agree on positions. */
export function normalizeText(text: string): string {
  return text.replace(/[‘’]/g, "'").replace(/[^\S\n]+/g, " ");
}

/**
 * Run every rule over a review, clause by clause. A dimension/value pair is
 * reported at most once per review. Spans index into normalizeText(text).
 *
 * ponytail: regex negation covers short, direct phrasing only. Sarcasm and
 * long-range negation are the LLM pass's job.
 */
export function matchRules(text: string): RuleMatch[] {
  const found = new Map<string, RuleMatch>();
  const normalized = normalizeText(text);
  let clauseStart = 0;

  // The capture group keeps the separators, which keeps the offsets right.
  for (const rawClause of normalized.split(new RegExp(`(${CLAUSE_BREAK.source})`, "i"))) {
    const offset = clauseStart;
    clauseStart += rawClause.length;
    // Blank out rather than remove, again to keep the offsets right.
    const clause = rawClause.toLowerCase().replace(FALSE_NEGATION, (m) => " ".repeat(m.length));
    if (!clause.trim()) continue;

    for (const rule of ALL_RULES) {
      const match = clause.match(rule.pattern);
      if (!match || rule.unless?.test(normalized)) continue;

      let { value, sentiment } = rule;
      let start = match.index!;
      let end = start + match[0].length;

      if (!rule.ownNegation) {
        const before = clause.slice(0, start);
        const negatedBefore = before.match(NEGATED_BEFORE);
        const negatedAfter = clause.slice(end).match(NEGATED_AFTER);
        if (negatedBefore && SOFTENED.test(before)) continue;
        if (negatedBefore || negatedAfter || NEGATED_INSIDE.test(match[0])) {
          if (!rule.whenNegated) continue;
          ({ value, sentiment } = rule.whenNegated);
          if (negatedBefore) start = negatedBefore.index!;
          if (negatedAfter) end += negatedAfter[0].length;
        }
      }

      const key = `${rule.dimension}:${value}`;
      if (!found.has(key)) {
        found.set(key, {
          dimension: rule.dimension, value, sentiment,
          evidence: rawClause.trim().slice(0, 80),
          span: [offset + start, offset + end],
        });
      }
    }
  }

  return [...found.values()];
}
