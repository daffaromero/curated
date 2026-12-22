import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Place, PlaceFilters } from "../types/place";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function priceRangeText(range: 1 | 2 | 3 | 4 | null): string {
  if (!range) return "Unknown";
  const map = {
    1: "Budget (< 30k)",
    2: "Mid-range (30–60k)",
    3: "Upper-mid (60–100k)",
    4: "Premium (> 100k)",
  } as const;
  return map[range];
}

export function wifiLabel(wifi: Place["wfc"]["wifi"]): string {
  if (wifi.available === null) return "Unknown";
  if (!wifi.available) return "No WiFi";
  return wifi.speed ? { slow: "Slow WiFi", moderate: "OK WiFi", fast: "Fast WiFi" }[wifi.speed] : "WiFi";
}

/** "ample" → "Ample", null → "Unknown" */
export function valueLabel(value: string | null | undefined): string {
  return value ? value[0].toUpperCase() + value.slice(1) : "Unknown";
}

export function cityLabel(city: string): string {
  return city === "jakarta" ? "Jakarta" : "Yogyakarta";
}

const TONES: Record<string, string> = {
  fast: "green", ample: "green", quiet: "green", great: "green", good: "green",
  moderate: "amber", limited: "amber", maybe: "amber",
  slow: "red", none: "red", loud: "red", poor: "red",
};

export const hasTone = (value: string) => value in TONES;

/** Colour for a WFC value or verdict; neutral grey when unknown. */
export function toneColor(value: string | null | undefined): string {
  const tone = value ? TONES[value] : undefined;
  return tone ? `var(--color-wfc-${tone})` : "var(--color-wfc-unknown)";
}

export const DEFAULT_FILTERS: PlaceFilters = {
  city: "all",
  wifiAvailable: false,
  plugs: "any",
  prayerRoom: null,
  noiseLevel: "any",
  parking: null,
  maxPriceRange: 4,
  query: "",
};

// ─── Filter logic for the static demo; the API does the same in SQL ───────

export function filterPlaces(places: Place[], filters: PlaceFilters): Place[] {
  return places.filter((p) => {
    if (filters.city !== "all" && p.city !== filters.city) return false;
    if (filters.wifiAvailable && !p.wfc.wifi.available) return false;
    if (filters.plugs !== "any" && p.wfc.plugs !== filters.plugs) return false;
    if (filters.prayerRoom === true && !p.wfc.prayerRoom) return false;
    if (filters.noiseLevel !== "any" && p.wfc.noiseLevel !== filters.noiseLevel) return false;
    if (filters.parking === true && (p.wfc.parking ?? "none") === "none") return false;
    if (filters.maxPriceRange < 4 && (p.wfc.menu.priceRange ?? 4) > filters.maxPriceRange) return false;
    if (filters.query) {
      const q = filters.query.toLowerCase();
      if (!p.name.toLowerCase().includes(q) && !p.area.toLowerCase().includes(q)) return false;
    }
    return true;
  });
}
