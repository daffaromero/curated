import { getPlaces } from "@/lib/api";
import type { PlaceFilters } from "../types/place";
import { useAsync } from "./useAsync";

export function usePlaces(filters: PlaceFilters) {
  const { data, ...rest } = useAsync(JSON.stringify(filters), (signal) => getPlaces(filters, signal));
  return { places: data ?? [], ...rest };
}
