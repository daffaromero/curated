import { expect, test } from "bun:test";
import { DEFAULT_FILTERS, filterPlaces } from "../lib/utils";
import { buildSamplePlaces } from "./sample-places";

test("samples show the full range of verdicts", async () => {
  const labels = Object.fromEntries((await buildSamplePlaces()).map((p) => [p.id, p.verdict!.label]));
  expect(labels).toMatchObject({ "kopi-contoh": "great", "warung-umpama": "poor", "kedai-andai": "unknown" });
});

test("filters never match on an unknown value", async () => {
  const places = await buildSamplePlaces();
  const unknownPlugs = places.find((p) => p.id === "kedai-andai")!;
  expect(unknownPlugs.wfc.plugs).toBeNull();
  for (const plugs of ["ample", "limited", "none"] as const) {
    expect(filterPlaces(places, { ...DEFAULT_FILTERS, plugs })).not.toContain(unknownPlugs);
  }
});
