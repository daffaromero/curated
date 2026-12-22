/**
 * scripts/lib/api-calls.ts
 *
 * One counter for every outbound API request, whichever provider it goes to.
 * Count at the point of sending, so retries and failed requests are included:
 * they cost quota too.
 */

const counts: Record<string, number> = {};

export function countApiCall(label: string): void {
  counts[label] = (counts[label] ?? 0) + 1;
}

export function apiCallCounts(): Record<string, number> {
  return { ...counts };
}

export function totalApiCalls(): number {
  return Object.values(counts).reduce((a, b) => a + b, 0);
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
