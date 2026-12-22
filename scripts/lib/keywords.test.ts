import { expect, test } from "bun:test";
import { matchRules, normalizeText } from "./keywords";

const signals = (text: string) =>
  matchRules(text).map((m) => `${m.dimension}=${m.value}`).sort();

const CASES: Array<[text: string, expected: string[]]> = [
  // Indonesian
  ["wifi kenceng, colokan banyak", ["plugs=ample", "wifi_speed=fast"]],
  ["wifinya kenceng, colokannya banyak", ["plugs=ample", "wifi_speed=fast"]],
  ["wifi kurang stabil", ["wifi_speed=slow"]],
  ["wifinya ga lemot", ["wifi_speed=moderate"]],
  ["tidak ada wifi", ["wifi_available=false"]],
  ["colokan susah dicari", ["plugs=limited"]],
  ["colokan ada di setiap meja", ["plugs=ample"]],
  ["ga ada colokan", ["plugs=none"]],
  ["tempatnya tenang", ["noise=quiet"]],
  ["tidak berisik", ["noise=quiet"]],
  ["ga terlalu rame", ["noise=moderate"]],
  ["ada mushola", ["prayer_room=true"]],
  ["tidak ada mushola", ["prayer_room=false"]],
  ["musholanya ga ada", ["prayer_room=false"]],
  ["tanpa batas waktu", ["time_limit=false"]],
  ["parkir luas", ["parking=free"]],
  // English
  ["fast wifi, plenty of outlets", ["plugs=ample", "wifi_speed=fast"]],
  ["good wifi", ["wifi_speed=fast"]],
  ["slow wifi", ["wifi_speed=slow"]],
  ["the wifi is slow", ["wifi_speed=slow"]],
  ["wifi not good", ["wifi_speed=slow"]],
  ["the wifi isn’t stable", ["wifi_speed=slow"]],
  ["lots of plugs", ["plugs=ample"]],
  ["plenty of power outlets", ["plugs=ample"]],
  ["power sockets everywhere", ["plugs=ample"]],
  ["not enough outlets", ["plugs=limited"]],
  ["hardly any plugs", ["plugs=limited"]],
  ["no wifi password needed", []],
  ["no power outlets", ["plugs=none"]],
  ["quiet place", ["noise=quiet"]],
  ["not noisy at all", ["noise=quiet"]],
  ["not too loud", ["noise=moderate"]],
  ["no prayer room", ["prayer_room=false"]],
  ["prayer room is not available", ["prayer_room=false"]],
  ["no time limit", ["time_limit=false"]],
  ["max 2 hours", ["time_limit=true"]],
  ["the food was not good", ["food=poor"]],
  // Clauses and look-alikes
  ["wifi kenceng, tidak ada colokan", ["plugs=none", "wifi_speed=fast"]],
  ["noisy but fast wifi", ["noise=loud", "wifi_speed=fast"]],
  ["not quiet and fast wifi", ["noise=loud", "wifi_speed=fast"]],
  ["no problem with the wifi, fast internet", ["wifi_speed=fast"]],
  ["wifi and good coffee", []],
  ["great latte art", []],
];

test.each(CASES)("%s", (text, expected) => {
  expect(signals(text)).toEqual(expected);
});

test("a signal repeated within one review is reported once", () => {
  expect(signals("wifi cepat, internet lancar, fast wifi")).toEqual(["wifi_speed=fast"]);
});

test("spans cover the words that mattered, negation included", () => {
  const text = "Kopinya enak,  tapi tidak ada mushola. Wifi isn’t stable, musholanya ga ada";
  const words = matchRules(text).map((m) => normalizeText(text).slice(...m.span));
  expect(words).toEqual(["tidak ada mushola", "Wifi isn't stable"]);
  expect(matchRules("musholanya ga ada")[0].span).toEqual([0, 17]);
});
