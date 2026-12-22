import { expect, test } from "bun:test";
import { findExistingPlace } from "./place-dedup";

const saved = [{ id: "kopikina", name: "Kopikina", lat: -6.23, lng: 106.85, googlePlaceId: "ChIJ1", mapsPath: "/g/1" }];
const match = (c: Partial<(typeof saved)[0]>) =>
  findExistingPlace(saved, { name: "Kopikina", lat: -6.23, lng: 106.85, ...{ googlePlaceId: null, mapsPath: null }, ...c })?.reason ?? null;

test("exact keys win even when the name and location moved", () => {
  expect(match({ name: "Renamed", lat: -6.5, googlePlaceId: "ChIJ1" })).toBe("google_place_id");
  expect(match({ name: "Renamed", lat: -6.5, mapsPath: "/g/1" })).toBe("maps_path");
});

test("across sources with no shared key, a similar name nearby matches", () => {
  expect(match({ name: "Kopikina Tebet", lat: -6.2301, googlePlaceId: "ChIJ2" })).toBe("name_and_proximity");
});

test("another branch of the same chain, or another cafe next door, does not match", () => {
  expect(match({ lat: -6.275 })).toBeNull();
  expect(match({ name: "Anomali" })).toBeNull();
});
