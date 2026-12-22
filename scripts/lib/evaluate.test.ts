import { expect, test } from "bun:test";
import { emptyTallies, parseLabelFile, precision, recall, tallyReview } from "./evaluate";

const signal = (dimension: "plugs" | "noise" | "prayer_room" | "wifi_speed", value: string) => ({ dimension, value });

test("each kind of outcome lands in its own column", () => {
  const t = emptyTallies();
  tallyReview(
    { plugs: "ample", noise: "quiet", prayer_room: "true" },
    [signal("plugs", "ample"), signal("noise", "loud"), signal("wifi_speed", "fast")],
    t
  );
  expect(t.plugs).toMatchObject({ correct: 1 });
  expect(t.noise).toMatchObject({ wrong: 1 });
  expect(t.prayer_room).toMatchObject({ missed: 1 });
  expect(t.wifi_speed).toMatchObject({ invented: 1 });
});

test("a contradictory answer is wrong, a described prayer room still exists", () => {
  const t = emptyTallies();
  tallyReview({ noise: "quiet", prayer_room: "true" }, [
    signal("noise", "quiet"), signal("noise", "loud"), signal("prayer_room", "true"), signal("prayer_room", "small"),
  ], t);
  expect(t.noise).toMatchObject({ wrong: 1, correct: 0 });
  expect(t.prayer_room).toMatchObject({ correct: 1 });
});

test("precision and recall, with no division by zero", () => {
  const t = { correct: 6, wrong: 2, missed: 4, invented: 0 };
  expect(precision(t)).toBe(0.75);
  expect(recall(t)).toBe(0.5);
  expect(precision({ correct: 0, wrong: 0, missed: 3, invented: 0 })).toBeNull();
});

test("a labels file with an unknown label is rejected", () => {
  const file = (labels: object) => JSON.stringify([{ id: "1", text: "x", labels }]);
  expect(parseLabelFile(file({ plugs: "ample" }))).toHaveLength(1);
  expect(() => parseLabelFile(file({ plugs: "loads" }))).toThrow("plugs=loads");
});
