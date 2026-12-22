import { getPlace } from "@/lib/api";
import { useAsync } from "./useAsync";

export function usePlace(id: string) {
  const { data, ...rest } = useAsync(`place:${id}`, (signal) => getPlace(id, signal));
  return { place: data ?? null, ...rest };
}
