import type { EnrichedRessourcenLinks } from '@/types/enriched';
import type { Kategorien, RessourcenLinks } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface RessourcenLinksMaps {
  kategorienMap: Map<string, Kategorien>;
}

export function enrichRessourcenLinks(
  ressourcenLinks: RessourcenLinks[],
  maps: RessourcenLinksMaps
): EnrichedRessourcenLinks[] {
  return ressourcenLinks.map(r => ({
    ...r,
    ressource_kategorieName: resolveDisplay(r.fields.ressource_kategorie, maps.kategorienMap, 'kategoriename'),
  }));
}
