import type { WfcVerdict } from "../../scripts/lib/wfc-score";

export type City = "jakarta" | "yogyakarta";
export type NoiseLevel = "quiet" | "moderate" | "loud";
export type PlugAvailability = "none" | "limited" | "ample";
export type WifiSpeed = "slow" | "moderate" | "fast";
export type ParkingType = "none" | "paid" | "free";
export type SeatingType = "solo" | "communal" | "sofa" | "bar" | "outdoor";

/** null means nobody has told us, which the UI shows as "Unknown". */
export interface WfcFeatures {
  seating: {
    types: SeatingType[];
    capacity: "small" | "medium" | "large" | null;
    /** Maximum hours you can stay; undefined = none known */
    timeLimitHours?: number;
  };
  wifi: {
    available: boolean | null;
    speed?: WifiSpeed;
    requiresPassword: boolean | null;
  };
  plugs: PlugAvailability | null;
  prayerRoom: boolean | null;
  noiseLevel: NoiseLevel | null;
  parking: ParkingType | null;
  menu: {
    coffeeSpecialty: boolean | null;
    nonCoffee: boolean | null;
    food: boolean | null;
    highlights?: string[];
    /** 1 = budget (< 30k IDR), 2 = mid (30–60k), 3 = upper (60–100k), 4 = premium (> 100k) */
    priceRange: 1 | 2 | 3 | 4 | null;
  };
}

export interface Place {
  id: string;
  name: string;
  city: City;
  /** Neighbourhood / district, e.g. "Kemang", "Malioboro area" */
  area: string;
  address: string;
  coordinates: { lat: number; lng: number };
  googlePlaceId?: string;
  photos: string[];
  googleRating?: number;
  totalRatings?: number;
  /** Human-readable lines, e.g. ["Mon–Fri: 08:00–22:00"] */
  openingHours: string[];
  website?: string;
  instagram?: string;
  wfc: WfcFeatures;
  tags: string[];
  /** ISO date when WFC info was last verified, "" if never */
  lastVerified: string;
  /** Raw note from the curator's Google Maps list */
  curatorNote?: string;
  /** How the score was reached; only for places scored from reviews */
  verdict?: WfcVerdict;
}

export interface PlaceFilters {
  city: City | "all";
  wifiAvailable: boolean;
  plugs: PlugAvailability | "any";
  prayerRoom: boolean | null;
  noiseLevel: NoiseLevel | "any";
  parking: boolean | null;
  maxPriceRange: 1 | 2 | 3 | 4;
  query: string;
}
