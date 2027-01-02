import { useEffect, useState } from "react";
import { api, errorMessage } from "../lib/api.js";

export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0); // changing this re-runs the fetch

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get(path)
      .then((res) => {
        if (!cancelled) {
          setData(res.data.data);
          setError("");
        }
      })
      .catch((e) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true; // ignore answers that arrive after we left the page
    };
  }, [path, tick]);

  return { data, loading, error, reload: () => setTick((t) => t + 1) };
}