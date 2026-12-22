import { useEffect, useState } from "react";

type State<T> = { key: string; data?: T; error?: string };

/**
 * Load data whenever `key` changes, aborting the previous load. `key` must
 * describe everything `load` depends on.
 */
export function useAsync<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<State<T>>({ key: "" });

  useEffect(() => {
    const controller = new AbortController();
    const settle = (next: State<T>) => {
      if (!controller.signal.aborted) setState(next);
    };
    load(controller.signal).then(
      (data) => settle({ key, data }),
      (err: Error) => settle({ key, error: err.message })
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `load` is a new closure each render; `key` stands in for it
  }, [key]);

  const current = state.key === key ? state : undefined;
  return { data: current?.data, error: current?.error ?? null, loading: !current };
}
