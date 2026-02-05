import { useState, useEffect, useCallback } from "preact/hooks";
import { api } from "../lib/api";

/**
 * Generic data-fetching hook.
 * Usage: const { data, loading, error, refetch } = useApi<MyType>("/admin/stats");
 */
export function useApi<T = unknown>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ success: boolean; data: T }>(path);
      setData(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}
