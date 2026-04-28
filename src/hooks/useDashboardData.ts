import { useState, useEffect, useMemo, useCallback } from 'react';
import type { RessourcenLinks, Kategorien } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [ressourcenLinks, setRessourcenLinks] = useState<RessourcenLinks[]>([]);
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [ressourcenLinksData, kategorienData] = await Promise.all([
        LivingAppsService.getRessourcenLinks(),
        LivingAppsService.getKategorien(),
      ]);
      setRessourcenLinks(ressourcenLinksData);
      setKategorien(kategorienData);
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
        const [ressourcenLinksData, kategorienData] = await Promise.all([
          LivingAppsService.getRessourcenLinks(),
          LivingAppsService.getKategorien(),
        ]);
        setRessourcenLinks(ressourcenLinksData);
        setKategorien(kategorienData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const kategorienMap = useMemo(() => {
    const m = new Map<string, Kategorien>();
    kategorien.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kategorien]);

  return { ressourcenLinks, setRessourcenLinks, kategorien, setKategorien, loading, error, fetchAll, kategorienMap };
}