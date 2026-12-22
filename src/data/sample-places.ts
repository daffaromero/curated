/**
 * Fictional cafes with made-up reviews, so a fresh clone and the public demo
 * have something to show. Only the inputs are invented: every score, label and
 * "Unknown" comes out of the same pipeline that `bun run discover` uses.
 */

import type { PlaceAmenities } from "../../scripts/lib/places-api";
import { scoreReviews } from "../../scripts/lib/score-reviews";
import { verdictToColumns } from "../../scripts/lib/wfc-score";
import type { City, Place } from "../types/place";
import type { RawReview } from "../types/review";

interface Sample {
  id: string;
  name: string;
  city: City;
  area: string;
  coordinates: { lat: number; lng: number };
  priceRange: 1 | 2 | 3 | null;
  amenities?: PlaceAmenities;
  reviews: Array<[rating: RawReview["rating"], text: string]>;
}

const SAMPLES: Sample[] = [
  {
    id: "kopi-contoh", name: "Kopi Contoh", city: "jakarta", area: "Senopati",
    coordinates: { lat: -6.2372, lng: 106.809 }, priceRange: 2,
    amenities: { servesLunch: true, parkingOptions: { paidParkingLot: true } },
    reviews: [
      [5, "Wifinya kenceng, colokannya banyak, tempatnya tenang. Betah kerja seharian."],
      [5, "Fast wifi, plenty of outlets and a quiet second floor. No time limit."],
      [4, "Tempatnya luas, ada mushola di belakang, bersih."],
      [5, "Spacious, and the internet is reliable enough for video calls."],
    ],
  },
  {
    id: "ruang-misal", name: "Ruang Misal", city: "jakarta", area: "Tebet",
    coordinates: { lat: -6.2354, lng: 106.8484 }, priceRange: 1,
    amenities: { servesLunch: true },
    reviews: [
      [4, "Wifi lumayan, colokan banyak. Agak rame kalau sore."],
      [4, "The wifi is decent and there are lots of plugs, but it gets loud after work."],
      [3, "Tidak ada mushola, tapi parkirnya gratis."],
    ],
  },
  {
    id: "warung-umpama", name: "Warung Umpama", city: "jakarta", area: "Kemang",
    coordinates: { lat: -6.2607, lng: 106.814 }, priceRange: 2,
    reviews: [
      [2, "Wifi lemot, colokan susah dicari, berisik banget."],
      [2, "Slow wifi, not enough outlets, and really noisy at lunch. Max 2 hours."],
      [4, "Kopinya enak, tempatnya sempit."],
    ],
  },
  {
    id: "kedai-andai", name: "Kedai Andai", city: "jakarta", area: "Menteng",
    coordinates: { lat: -6.196, lng: 106.832 }, priceRange: null,
    reviews: [
      [5, "Wifi kenceng banget di sini!"],
      [5, "Great pour-over, friendly staff, fast wifi."],
    ],
  },
  {
    id: "sudut-tenang", name: "Sudut Tenang", city: "yogyakarta", area: "Kotabaru",
    coordinates: { lat: -7.783, lng: 110.373 }, priceRange: 1,
    amenities: { outdoorSeating: true, parkingOptions: { freeParkingLot: true } },
    reviews: [
      [5, "Sepi dan tenang, cocok buat nugas. Colokan ada di setiap meja."],
      [5, "Quiet, calm, power sockets everywhere. Wifi is good."],
      [4, "Wifinya stabil. Ada mushola kecil di lantai bawah."],
    ],
  },
  {
    id: "teras-ibarat", name: "Teras Ibarat", city: "yogyakarta", area: "Prawirotaman",
    coordinates: { lat: -7.818, lng: 110.367 }, priceRange: 2,
    amenities: { servesDinner: true, outdoorSeating: true },
    reviews: [
      [4, "Tidak berisik, makanannya enak, parkir luas."],
      [4, "Not noisy at all and the food is really good. Few outlets though."],
      [3, "Wifi kurang stabil, colokan cuma sedikit."],
      [3, "Wifi not good on the terrace."],
    ],
  },
];

const PUBLISHED = "2026-11-01T00:00:00Z";

export async function buildSamplePlaces(): Promise<Place[]> {
  return Promise.all(
    SAMPLES.map(async ({ reviews, amenities, priceRange, ...identity }): Promise<Place> => {
      const { verdict } = await scoreReviews(
        reviews.map(([rating, text], i) => ({
          reviewId: `${identity.id}-${i}`, authorName: "Sample", publishedAt: PUBLISHED, rating, text,
        })),
        amenities
      );
      const c = verdictToColumns(verdict);

      return {
        ...identity,
        address: `${identity.area} (fictional)`,
        photos: [],
        openingHours: [],
        wfc: {
          seating: {
            types: amenities?.outdoorSeating ? ["outdoor"] : [],
            capacity: c.wfcSeatingCapacity as Place["wfc"]["seating"]["capacity"],
          },
          wifi: {
            available: c.wfcWifiAvailable,
            speed: (c.wfcWifiSpeed ?? undefined) as Place["wfc"]["wifi"]["speed"],
            requiresPassword: null,
          },
          plugs: c.wfcPlugs as Place["wfc"]["plugs"],
          prayerRoom: c.wfcPrayerRoom,
          noiseLevel: c.wfcNoiseLevel as Place["wfc"]["noiseLevel"],
          parking: c.wfcParking as Place["wfc"]["parking"],
          menu: { coffeeSpecialty: null, nonCoffee: null, food: c.wfcFood, priceRange },
        },
        tags: ["sample"],
        lastVerified: "",
        verdict,
      };
    })
  );
}
