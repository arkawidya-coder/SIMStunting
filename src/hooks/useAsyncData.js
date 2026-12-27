import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';

/**
 * Hook reusable untuk memuat data asynchronous dari lapisan services
 * dengan penanganan konsisten untuk loading, error, forbidden (403), dan session expired (401).
 */
export function useAsyncData(fetcher, deps = []) {
  const { triggerSessionExpired } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isForbidden, setIsForbidden] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setIsForbidden(false);
    try {
      const result = await fetcher();
      setData(result);
    } catch (err) {
      if (err?.status === 401) {
        triggerSessionExpired();
        return;
      }
      if (err?.status === 403) {
        setIsForbidden(true);
        setError(err?.message || 'Anda tidak memiliki kewenangan untuk mengakses halaman ini.');
      } else {
        setError(err?.message || 'Gagal memuat data dari server.');
      }
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { data, setData, loading, error, isForbidden, reload: load };
}
