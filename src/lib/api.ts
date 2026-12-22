import type { Place, PlaceFilters } from "../types/place";
import { filterPlaces } from "./utils";

/** The public demo is a static site: sample cafes, no server, no database. */
export const IS_DEMO = Boolean(import.meta.env.VITE_DEMO);

const demoPlaces = async () => (await import("../data/sample-places")).buildSamplePlaces();

function toQuery(filters: PlaceFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (filters.city !== "all") p.set("city", filters.city);
  if (filters.wifiAvailable) p.set("wifi", "true");
  if (filters.plugs !== "any") p.set("plugs", filters.plugs);
  if (filters.noiseLevel !== "any") p.set("noise", filters.noiseLevel);
  if (filters.prayerRoom !== null) p.set("prayer_room", String(filters.prayerRoom));
  if (filters.parking !== null) p.set("parking", String(filters.parking));
  if (filters.maxPriceRange < 4) p.set("max_price", String(filters.maxPriceRange));
  if (filters.query.trim()) p.set("q", filters.query.trim());
  return p;
}

export async function getPlaces(filters: PlaceFilters, signal: AbortSignal): Promise<Place[]> {
  if (IS_DEMO) return filterPlaces(await demoPlaces(), filters);
  const res = await fetch(`/api/places?${toQuery(filters)}`, { signal });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

export async function getPlace(id: string, signal: AbortSignal): Promise<Place | null> {
  if (IS_DEMO) return (await demoPlaces()).find((p) => p.id === id) ?? null;
  const res = await fetch(`/api/places/${encodeURIComponent(id)}`, { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}
