import { useDashboardData } from '@/hooks/useDashboardData';
import type { Kategorien, RessourcenLinks } from '@/types/app';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { useState, useMemo, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { KategorienDialog } from '@/components/dialogs/KategorienDialog';
import { RessourcenLinksDialog } from '@/components/dialogs/RessourcenLinksDialog';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconSearch,
  IconExternalLink, IconBook, IconCategory, IconX,
  IconStarFilled, IconDownload, IconFile, IconPaperclip,
} from '@tabler/icons-react';
import { tx } from '@/i18n';

const APPGROUP_ID = '69f06f53600c520c61bae488';
const REPAIR_ENDPOINT = '/claude/build/repair';

// Color mapping for Kategorien farbe field
const FARBE_CLASSES: Record<string, string> = {
  blau: 'bg-blue-500/10 border-blue-500/30 text-blue-700',
  gruen: 'bg-green-500/10 border-green-500/30 text-green-700',
  orange: 'bg-orange-500/10 border-orange-500/30 text-orange-700',
  rot: 'bg-red-500/10 border-red-500/30 text-red-700',
  lila: 'bg-purple-500/10 border-purple-500/30 text-purple-700',
  tuerkis: 'bg-teal-500/10 border-teal-500/30 text-teal-700',
  gelb: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-700',
};

const FARBE_DOT: Record<string, string> = {
  blau: 'bg-blue-500',
  gruen: 'bg-green-500',
  orange: 'bg-orange-500',
  rot: 'bg-red-500',
  lila: 'bg-purple-500',
  tuerkis: 'bg-teal-500',
  gelb: 'bg-yellow-500',
};

const BEWERTUNG_STARS: Record<string, number> = {
  grundlegend: 1,
  empfehlenswert: 2,
  hervorragend: 3,
};

export default function DashboardOverview() {
  const {
    kategorien, ressourcenLinks,
    loading, error, fetchAll,
  } = useDashboardData();

  // Daten bei jedem Öffnen der Übersicht neu laden
  useEffect(() => { fetchAll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // All hooks BEFORE early returns
  const [selectedKategorie, setSelectedKategorie] = useState<Kategorien | null>(null);
  const [selectedRessource, setSelectedRessource] = useState<RessourcenLinks | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [ressourceSearch, setRessourceSearch] = useState('');

  // Kategorie dialog state
  const [kategorieDialogOpen, setKategorieDialogOpen] = useState(false);
  const [editKategorie, setEditKategorie] = useState<Kategorien | null>(null);
  const [deleteKategorie, setDeleteKategorie] = useState<Kategorien | null>(null);

  // Ressource dialog state
  const [ressourceDialogOpen, setRessourceDialogOpen] = useState(false);
  const [editRessource, setEditRessource] = useState<RessourcenLinks | null>(null);
  const [deleteRessource, setDeleteRessource] = useState<RessourcenLinks | null>(null);

  const filteredKategorien = useMemo(() => {
    if (!searchQuery.trim()) return kategorien;
    const q = searchQuery.toLowerCase();
    return kategorien.filter(k =>
      k.fields.kategoriename?.toLowerCase().includes(q) ||
      k.fields.themenbereich?.label?.toLowerCase().includes(q)
    );
  }, [kategorien, searchQuery]);

  const filteredRessourcen = useMemo(() => {
    let base = ressourcenLinks;
    if (selectedKategorie) {
      base = ressourcenLinks.filter(r =>
        extractRecordId(r.fields.ressource_kategorie) === selectedKategorie.record_id
      );
    }
    const q = ressourceSearch.toLowerCase();
    if (q) {
      base = base.filter(r =>
        r.fields.ressource_titel?.toLowerCase().includes(q) ||
        r.fields.autor_quelle?.toLowerCase().includes(q) ||
        r.fields.beschreibung_ressource?.toLowerCase().includes(q)
      );
    }
    return [...base].sort((a, b) =>
      (a.fields.ressource_titel ?? '').localeCompare(b.fields.ressource_titel ?? '', 'de')
    );
  }, [ressourcenLinks, selectedKategorie, ressourceSearch]);

  const ressourcenCountByKategorie = useMemo(() => {
    const counts: Record<string, number> = {};
    ressourcenLinks.forEach(r => {
      const id = extractRecordId(r.fields.ressource_kategorie);
      if (id) counts[id] = (counts[id] ?? 0) + 1;
    });
    return counts;
  }, [ressourcenLinks]);

  const ressourcenByType = useMemo(() => {
    const counts: Record<string, number> = {};
    ressourcenLinks.forEach(r => {
      const key = r.fields.ressourcentyp?.key ?? 'andere';
      counts[key] = (counts[key] ?? 0) + 1;
    });
    return counts;
  }, [ressourcenLinks]);

  const bewertungCounts = useMemo(() => ({
    grundlegend: ressourcenLinks.filter(r => r.fields.bewertung?.key === 'grundlegend').length,
    empfehlenswert: ressourcenLinks.filter(r => r.fields.bewertung?.key === 'empfehlenswert').length,
    hervorragend: ressourcenLinks.filter(r => r.fields.bewertung?.key === 'hervorragend').length,
  }), [ressourcenLinks]);

  // Keep detail panel in sync with fresh data after fetchAll
  const detailRessource = useMemo(
    () => selectedRessource
      ? ressourcenLinks.find(r => r.record_id === selectedRessource.record_id) ?? null
      : null,
    [selectedRessource, ressourcenLinks]
  );

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDeleteKategorie = async () => {
    if (!deleteKategorie) return;
    await LivingAppsService.deleteKategorienEntry(deleteKategorie.record_id);
    fetchAll();
    setDeleteKategorie(null);
    if (selectedKategorie?.record_id === deleteKategorie.record_id) setSelectedKategorie(null);
  };

  const handleDeleteRessource = async () => {
    if (!deleteRessource) return;
    await LivingAppsService.deleteRessourcenLink(deleteRessource.record_id);
    fetchAll();
    setDeleteRessource(null);
    if (selectedRessource?.record_id === deleteRessource.record_id) setSelectedRessource(null);
  };

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard
          title={tx('Kategorien')}
          value={String(kategorien.length)}
          description={tx('Wissensbereiche')}
          icon={<IconCategory size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title={tx('Ressourcen')}
          value={String(ressourcenLinks.length)}
          description={tx('Einträge gesamt')}
          icon={<IconBook size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title={tx('1 Stern')}
          value={String(bewertungCounts.grundlegend)}
          description={tx('Grundlegend')}
          icon={<IconStarFilled size={18} className="text-amber-400" />}
        />
        <StatCard
          title={tx('2 Sterne')}
          value={String(bewertungCounts.empfehlenswert)}
          description={tx('Empfehlenswert')}
          icon={<IconStarFilled size={18} className="text-amber-500" />}
        />
        <StatCard
          title={tx('3 Sterne')}
          value={String(bewertungCounts.hervorragend)}
          description={tx('Hervorragend')}
          icon={<IconStarFilled size={18} className="text-amber-600" />}
        />
      </div>

      {/* Main Layout: Kategorien + Ressourcen [+ Detail] */}
      <div className={`grid grid-cols-1 gap-6 items-start ${detailRessource ? 'lg:grid-cols-7' : 'lg:grid-cols-5'}`}>

        {/* Kategorien Panel */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="font-semibold text-foreground text-base">{tx('Kategorien')}</h2>
            <Button
              size="sm"
              onClick={() => { setEditKategorie(null); setKategorieDialogOpen(true); }}
              className="shrink-0"
            >
              <IconPlus size={14} className="mr-1 shrink-0" />
              <span className="hidden sm:inline">{tx('Neue Kategorie')}</span>
              <span className="sm:hidden">{tx('Neu')}</span>
            </Button>
          </div>

          <div className="relative">
            <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
            <Input
              placeholder={tx('Kategorien suchen...')}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>

          {/* "Alle" chip */}
          <button
            onClick={() => { setSelectedKategorie(null); setSelectedRessource(null); }}
            className={`w-full text-left px-3 py-2.5 rounded-xl border text-sm transition-colors flex items-center gap-2 ${
              selectedKategorie === null
                ? 'bg-primary text-primary-foreground border-primary font-medium'
                : 'bg-card border-border hover:bg-accent/50 text-foreground'
            }`}
          >
            <span className="text-base">📚</span>
            <span className="flex-1 truncate font-medium">{tx('Alle Ressourcen')}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded-md font-medium ${
              selectedKategorie === null ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'
            }`}>
              {ressourcenLinks.length}
            </span>
          </button>

          <div className="space-y-2 max-h-[calc(100vh-22rem)] overflow-y-auto pr-1">
            {filteredKategorien.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                {searchQuery ? tx('Keine Kategorien gefunden.') : tx('Noch keine Kategorien vorhanden.')}
              </div>
            ) : (
              filteredKategorien.map(kat => {
                const farbe = kat.fields.farbe?.key ?? 'blau';
                const colorClass = FARBE_CLASSES[farbe] ?? FARBE_CLASSES.blau;
                const dotClass = FARBE_DOT[farbe] ?? FARBE_DOT.blau;
                const isSelected = selectedKategorie?.record_id === kat.record_id;
                const resCount = ressourcenCountByKategorie[kat.record_id] ?? 0;

                return (
                  <div
                    key={kat.record_id}
                    className={`group rounded-xl border p-3 cursor-pointer transition-all ${
                      isSelected
                        ? `${colorClass} shadow-sm`
                        : 'bg-card border-border hover:border-primary/30 hover:bg-accent/30'
                    }`}
                    onClick={() => { setSelectedKategorie(isSelected ? null : kat); setSelectedRessource(null); }}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-xl shrink-0 mt-0.5">{kat.fields.icon_emoji || '📁'}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium text-sm truncate">{kat.fields.kategoriename || '—'}</span>
                          <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
                          {resCount > 0 && (
                            <span className={`text-xs px-1.5 py-0.5 rounded-md font-medium shrink-0 ${
                              isSelected ? 'bg-background/30 text-current' : 'bg-muted text-muted-foreground'
                            }`}>{resCount}</span>
                          )}
                        </div>
                        {kat.fields.themenbereich && (
                          <p className="text-xs text-muted-foreground truncate mt-0.5">{kat.fields.themenbereich.label}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                        <button
                          className="p-1 rounded-lg hover:bg-background/60 text-muted-foreground hover:text-foreground transition-colors"
                          onClick={() => { setEditKategorie(kat); setKategorieDialogOpen(true); }}
                          title={tx('Bearbeiten')}
                        >
                          <IconPencil size={13} />
                        </button>
                        <button
                          className="p-1 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          onClick={() => setDeleteKategorie(kat)}
                          title={tx('Löschen')}
                        >
                          <IconTrash size={13} />
                        </button>
                      </div>
                    </div>
                    {kat.fields.beschreibung_kategorie && (
                      <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 pl-8">
                        {kat.fields.beschreibung_kategorie}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Ressourcen Panel */}
        <div className={`${detailRessource ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-3`}>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-semibold text-foreground text-base truncate">
                {selectedKategorie
                  ? <><span className="mr-1">{selectedKategorie.fields.icon_emoji || '📁'}</span>{selectedKategorie.fields.kategoriename}</>
                  : tx('Alle Ressourcen')}
              </h2>
              {selectedKategorie && (
                <button
                  onClick={() => { setSelectedKategorie(null); setSelectedRessource(null); }}
                  className="p-0.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  title={tx('Filter aufheben')}
                >
                  <IconX size={14} />
                </button>
              )}
            </div>
            <Button
              size="sm"
              onClick={() => { setEditRessource(null); setRessourceDialogOpen(true); }}
              className="shrink-0"
            >
              <IconPlus size={14} className="mr-1 shrink-0" />
              <span className="hidden sm:inline">{tx('Neue Ressource')}</span>
              <span className="sm:hidden">{tx('Neu')}</span>
            </Button>
          </div>

          <div className="relative">
            <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
            <Input
              placeholder={tx('Ressourcen durchsuchen...')}
              value={ressourceSearch}
              onChange={e => setRessourceSearch(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>

          {/* Type filter chips */}
          {Object.keys(ressourcenByType).length > 1 && (
            <div className="flex gap-1.5 flex-wrap">
              {Object.entries(ressourcenByType)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([type, count]) => {
                  const opt = ressourcenLinks.find(r => r.fields.ressourcentyp?.key === type);
                  return (
                    <span key={type} className="inline-flex items-center gap-1 px-2 py-0.5 bg-muted rounded-full text-xs text-muted-foreground">
                      {opt?.fields.ressourcentyp?.label?.split(' ')[0] ?? type}
                      <span className="font-medium text-foreground">{count}</span>
                    </span>
                  );
                })}
            </div>
          )}

          <div className="space-y-2 max-h-[calc(100vh-22rem)] overflow-y-auto pr-1">
            {filteredRessourcen.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm flex flex-col items-center gap-3">
                <IconBook size={40} stroke={1.5} className="text-muted-foreground/50" />
                <span>
                  {ressourceSearch
                    ? tx('Keine Ressourcen für diese Suche gefunden.')
                    : selectedKategorie
                    ? tx('Noch keine Ressourcen in dieser Kategorie.')
                    : tx('Noch keine Ressourcen vorhanden.')}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setEditRessource(null); setRessourceDialogOpen(true); }}
                >
                  <IconPlus size={14} className="mr-1" /> {tx('Erste Ressource hinzufügen')}
                </Button>
              </div>
            ) : (
              filteredRessourcen.map(res => {
                const stars = BEWERTUNG_STARS[res.fields.bewertung?.key ?? ''] ?? 0;
                const isDetailSelected = detailRessource?.record_id === res.record_id;
                return (
                  <div
                    key={res.record_id}
                    className={`border rounded-xl p-3 transition-all cursor-pointer ${
                      isDetailSelected
                        ? 'bg-primary/5 border-primary ring-1 ring-primary/30'
                        : 'bg-card border-border hover:border-primary/30 hover:bg-accent/20'
                    }`}
                    onClick={() => setSelectedRessource(isDetailSelected ? null : res)}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-lg shrink-0 mt-0.5">{res.fields.ressourcentyp?.label?.split(' ')[0] ?? '📄'}</span>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm truncate">{res.fields.ressource_titel || '—'}</span>
                          {res.fields.kostenlos && (
                            <Badge variant="secondary" className="text-xs px-1.5 py-0 shrink-0 bg-green-500/10 text-green-700 border-green-500/20">
                              {tx('Kostenlos')}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {res.fields.autor_quelle && (
                            <span className="text-xs text-muted-foreground truncate">{res.fields.autor_quelle}</span>
                          )}
                          {res.fields.sprache && (
                            <span className="text-xs text-muted-foreground">{res.fields.sprache.label}</span>
                          )}
                          {stars > 0 && (
                            <span className="flex items-center gap-0.5 shrink-0">
                              {Array.from({ length: stars }).map((_, i) => (
                                <IconStarFilled key={i} size={10} className="text-amber-500" />
                              ))}
                            </span>
                          )}
                        </div>
                        {res.fields.beschreibung_ressource && (
                          <p className="text-xs text-muted-foreground line-clamp-2">{res.fields.beschreibung_ressource}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                        {res.fields.ressource_url && (
                          <a
                            href={res.fields.ressource_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                            title={tx('Link öffnen')}
                          >
                            <IconExternalLink size={13} />
                          </a>
                        )}
                        <button
                          className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                          onClick={() => { setEditRessource(res); setRessourceDialogOpen(true); }}
                          title={tx('Bearbeiten')}
                        >
                          <IconPencil size={13} />
                        </button>
                        <button
                          className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          onClick={() => setDeleteRessource(res)}
                          title={tx('Löschen')}
                        >
                          <IconTrash size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Detail Panel — erscheint wenn eine Ressource gewählt wurde */}
        {detailRessource && (
          <div className="lg:col-span-3 space-y-3">
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              {/* Header */}
              <div className="flex items-start gap-3 p-4 border-b border-border">
                <span className="text-2xl shrink-0 mt-0.5">{detailRessource.fields.ressourcentyp?.label?.split(' ')[0] ?? '📄'}</span>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground text-sm leading-snug">{detailRessource.fields.ressource_titel || '—'}</h3>
                  {detailRessource.fields.autor_quelle && (
                    <p className="text-xs text-muted-foreground mt-0.5">{detailRessource.fields.autor_quelle}</p>
                  )}
                  {detailRessource.fields.bewertung && (
                    <span className="inline-flex items-center gap-0.5 mt-1">
                      {Array.from({ length: BEWERTUNG_STARS[detailRessource.fields.bewertung.key] ?? 0 }).map((_, i) => (
                        <IconStarFilled key={i} size={11} className="text-amber-500" />
                      ))}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setSelectedRessource(null)}
                  className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  title={tx('Schließen')}
                >
                  <IconX size={14} />
                </button>
              </div>

              {/* Anhänge */}
              <div className="p-4 space-y-2.5">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <IconPaperclip size={12} className="shrink-0" />{tx('Anhänge')}
                </h4>

                {detailRessource.fields.ressource_datei_url ? (
                  <a
                    href={detailRessource.fields.ressource_datei_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <IconFile size={16} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {detailRessource.fields.ressource_datei || tx('Datei öffnen')}
                      </p>
                      <p className="text-xs text-muted-foreground">{tx('Anhang herunterladen')}</p>
                    </div>
                    <IconDownload size={14} className="text-muted-foreground shrink-0" />
                  </a>
                ) : detailRessource.fields.ressource_url ? (
                  <a
                    href={detailRessource.fields.ressource_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <IconExternalLink size={16} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{tx('Externer Link')}</p>
                      <p className="text-xs text-muted-foreground truncate">{detailRessource.fields.ressource_url}</p>
                    </div>
                    <IconExternalLink size={14} className="text-muted-foreground shrink-0" />
                  </a>
                ) : (
                  <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-lg">
                    <IconFile size={14} className="text-muted-foreground shrink-0" />
                    <span className="text-sm text-muted-foreground">{tx('Kein Anhang vorhanden')}</span>
                  </div>
                )}
              </div>

              {/* Beschreibung */}
              {detailRessource.fields.beschreibung_ressource && (
                <div className="px-4 pb-3 space-y-1.5">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{tx('Beschreibung')}</h4>
                  <p className="text-sm text-foreground leading-relaxed">{detailRessource.fields.beschreibung_ressource}</p>
                </div>
              )}

              {/* Metadaten */}
              <div className="px-4 pb-3 flex flex-wrap gap-1.5">
                {detailRessource.fields.ressourcentyp && (
                  <Badge variant="outline" className="text-xs">{detailRessource.fields.ressourcentyp.label}</Badge>
                )}
                {detailRessource.fields.sprache && (
                  <Badge variant="outline" className="text-xs">{detailRessource.fields.sprache.label}</Badge>
                )}
                {detailRessource.fields.kostenlos && (
                  <Badge variant="secondary" className="text-xs bg-green-500/10 text-green-700 border-green-500/20">
                    {tx('Kostenlos')}
                  </Badge>
                )}
              </div>

              {/* Aktionen */}
              <div className="px-4 pb-4 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => { setEditRessource(detailRessource); setRessourceDialogOpen(true); }}
                >
                  <IconPencil size={13} className="mr-1 shrink-0" />{tx('Bearbeiten')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive hover:bg-destructive/10 shrink-0 border-destructive/30"
                  onClick={() => setDeleteRessource(detailRessource)}
                >
                  <IconTrash size={13} />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Kategorie Dialog */}
      <KategorienDialog
        open={kategorieDialogOpen}
        onClose={() => { setKategorieDialogOpen(false); setEditKategorie(null); }}
        onSubmit={async (fields) => {
          if (editKategorie) {
            await LivingAppsService.updateKategorienEntry(editKategorie.record_id, fields);
          } else {
            await LivingAppsService.createKategorienEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editKategorie?.fields}
        recordId={editKategorie?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Kategorien']}
      />

      {/* Ressource Dialog */}
      <RessourcenLinksDialog
        open={ressourceDialogOpen}
        onClose={() => { setRessourceDialogOpen(false); setEditRessource(null); }}
        onSubmit={async (fields) => {
          if (editRessource) {
            await LivingAppsService.updateRessourcenLink(editRessource.record_id, fields);
          } else {
            await LivingAppsService.createRessourcenLink(fields);
          }
          fetchAll();
        }}
        defaultValues={editRessource?.fields}
        recordId={editRessource?.record_id}
        kategorienList={kategorien}
        enablePhotoScan={AI_PHOTO_SCAN['RessourcenLinks']}
      />

      {/* Confirm Dialogs */}
      <ConfirmDialog
        open={!!deleteKategorie}
        title={tx('Kategorie löschen')}
        description={tx`Soll "${deleteKategorie?.fields.kategoriename}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteKategorie}
        onClose={() => setDeleteKategorie(null)}
      />
      <ConfirmDialog
        open={!!deleteRessource}
        title={tx('Ressource löschen')}
        description={tx`Soll "${deleteRessource?.fields.ressource_titel}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteRessource}
        onClose={() => setDeleteRessource(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-8 w-full" />
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
        <div className="lg:col-span-3 space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-full" />
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus(tx('Reparatur wird gestartet...'));
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) { /* i18n-exempt */
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">{tx('Dashboard repariert')}</h3>
          <p className="text-sm text-muted-foreground max-w-xs">{tx('Das Problem wurde behoben. Bitte laden Sie die Seite neu.')}</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />{tx('Neu laden')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">{tx('Fehler beim Laden')}</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>{tx('Erneut versuchen')}</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? tx('Reparatur läuft...') : tx('Dashboard reparieren')}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">{tx('Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.')}</p>}
    </div>
  );
}
