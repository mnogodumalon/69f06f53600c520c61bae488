import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kategorien, RessourcenLinks } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [ressourcenLinks, setRessourcenLinks] = useState<RessourcenLinks[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kategorienData, ressourcenLinksData] = await Promise.all([
        LivingAppsService.getKategorien(),
        LivingAppsService.getRessourcenLinks(),
      ]);
      setKategorien(kategorienData);
      setRessourcenLinks(ressourcenLinksData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [kategorienData, ressourcenLinksData] = await Promise.all([
          LivingAppsService.getKategorien(),
          LivingAppsService.getRessourcenLinks(),
        ]);
        setKategorien(kategorienData);
        setRessourcenLinks(ressourcenLinksData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  return { kategorien, setKategorien, ressourcenLinks, setRessourcenLinks, loading, error, fetchAll };
}