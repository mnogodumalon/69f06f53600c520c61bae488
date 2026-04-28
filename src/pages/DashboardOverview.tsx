import { useDashboardData } from '@/hooks/useDashboardData';
import type { Kategorien, RessourcenLinks } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { KategorienDialog } from '@/components/dialogs/KategorienDialog';
import { RessourcenLinksDialog } from '@/components/dialogs/RessourcenLinksDialog';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconSearch,
  IconExternalLink, IconBook, IconCategory, IconX,
  IconStar, IconStarFilled, IconTag,
} from '@tabler/icons-react';

const APPGROUP_ID = '69f06f53600c520c61bae488';
const REPAIR_ENDPOINT = '/claude/build/repair';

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

  // All hooks BEFORE early returns
  const [selectedKategorie, setSelectedKategorie] = useState<Kategorien | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [ressourceSearch, setRessourceSearch] = useState('');

  const [kategorieDialogOpen, setKategorieDialogOpen] = useState(false);
  const [editKategorie, setEditKategorie] = useState<Kategorien | null>(null);
  const [deleteKategorie, setDeleteKategorie] = useState<Kategorien | null>(null);

  const [ressourceDialogOpen, setRessourceDialogOpen] = useState(false);
  const [editRessource, setEditRessource] = useState<RessourcenLinks | null>(null);
  const [deleteRessource, setDeleteRessource] = useState<RessourcenLinks | null>(null);

  // Kategorie-Zuordnungen: resource_id → kategorie_id (in localStorage)
  const [categoryAssignments, setCategoryAssignments] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('resource-category-map') ?? '{}');
    } catch {
      return {};
    }
  });

  const assignCategory = (resourceId: string, kategorieId: string | null) => {
    setCategoryAssignments(prev => {
      const next = { ...prev };
      if (kategorieId === null) {
        delete next[resourceId];
      } else {
        next[resourceId] = kategorieId;
      }
      try { localStorage.setItem('resource-category-map', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const categoryResourceCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(categoryAssignments).forEach(katId => {
      counts[katId] = (counts[katId] ?? 0) + 1;
    });
    return counts;
  }, [categoryAssignments]);

  const filteredKategorien = useMemo(() => {
    const base = searchQuery.trim()
      ? kategorien.filter(k =>
          k.fields.kategoriename?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          k.fields.themenbereich?.label?.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : kategorien;
    return [...base].sort((a, b) =>
      (a.fields.kategoriename ?? '').localeCompare(b.fields.kategoriename ?? '', 'de')
    );
  }, [kategorien, searchQuery]);

  const filteredRessourcen = useMemo(() => {
    const q = ressourceSearch.toLowerCase();
    let base = q
      ? ressourcenLinks.filter(r =>
          r.fields.ressource_titel?.toLowerCase().includes(q) ||
          r.fields.autor_quelle?.toLowerCase().includes(q) ||
          r.fields.beschreibung_ressource?.toLowerCase().includes(q)
        )
      : ressourcenLinks;
    if (selectedKategorie) {
      base = base.filter(r => categoryAssignments[r.record_id] === selectedKategorie.record_id);
    }
    return [...base].sort((a, b) =>
      (a.fields.ressource_titel ?? '').localeCompare(b.fields.ressource_titel ?? '', 'de')
    );
  }, [ressourcenLinks, ressourceSearch, selectedKategorie, categoryAssignments]);

  const ressourcenByType = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredRessourcen.forEach(r => {
      const key = r.fields.ressourcentyp?.key ?? 'andere';
      counts[key] = (counts[key] ?? 0) + 1;
    });
    return counts;
  }, [filteredRessourcen]);

  const kostenlosCount = useMemo(() =>
    ressourcenLinks.filter(r => r.fields.kostenlos === true).length,
    [ressourcenLinks]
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
  };

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Kategorien"
          value={String(kategorien.length)}
          description="Wissensbereiche"
          icon={<IconCategory size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Ressourcen"
          value={String(ressourcenLinks.length)}
          description="Einträge gesamt"
          icon={<IconBook size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kostenlos"
          value={String(kostenlosCount)}
          description="Frei verfügbar"
          icon={<IconStarFilled size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Hervorragend"
          value={String(ressourcenLinks.filter(r => r.fields.bewertung?.key === 'hervorragend').length)}
          description="Pflichtlektüre"
          icon={<IconStar size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Main Layout: Kategorien + Ressourcen */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">

        {/* Kategorien Panel */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="font-semibold text-foreground text-base">Kategorien</h2>
            <Button
              size="sm"
              onClick={() => { setEditKategorie(null); setKategorieDialogOpen(true); }}
              className="shrink-0"
            >
              <IconPlus size={14} className="mr-1 shrink-0" />
              <span className="hidden sm:inline">Neue Kategorie</span>
              <span className="sm:hidden">Neu</span>
            </Button>
          </div>

          <div className="relative">
            <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
            <Input
              placeholder="Kategorien suchen..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>

          {/* "Alle" chip */}
          <button
            onClick={() => setSelectedKategorie(null)}
            className={`w-full text-left px-3 py-2.5 rounded-xl border text-sm transition-colors flex items-center gap-2 ${
              selectedKategorie === null
                ? 'bg-primary text-primary-foreground border-primary font-medium'
                : 'bg-card border-border hover:bg-accent/50 text-foreground'
            }`}
          >
            <span className="text-base">📚</span>
            <span className="flex-1 truncate font-medium">Alle Ressourcen</span>
            <span className={`text-xs px-1.5 py-0.5 rounded-md font-medium ${
              selectedKategorie === null ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'
            }`}>
              {ressourcenLinks.length}
            </span>
          </button>

          <div className="space-y-2 max-h-[calc(100vh-22rem)] overflow-y-auto pr-1">
            {filteredKategorien.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">
                {searchQuery ? 'Keine Kategorien gefunden.' : 'Noch keine Kategorien vorhanden.'}
              </div>
            ) : (
              filteredKategorien.map(kat => {
                const farbe = kat.fields.farbe?.key ?? 'blau';
                const colorClass = FARBE_CLASSES[farbe] ?? FARBE_CLASSES.blau;
                const dotClass = FARBE_DOT[farbe] ?? FARBE_DOT.blau;
                const isSelected = selectedKategorie?.record_id === kat.record_id;
                const count = categoryResourceCounts[kat.record_id] ?? 0;

                return (
                  <div
                    key={kat.record_id}
                    className={`group rounded-xl border p-3 cursor-pointer transition-all ${
                      isSelected
                        ? `${colorClass} shadow-sm`
                        : 'bg-card border-border hover:border-primary/30 hover:bg-accent/30'
                    }`}
                    onClick={() => setSelectedKategorie(isSelected ? null : kat)}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-xl shrink-0 mt-0.5">{kat.fields.icon_emoji || '📁'}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium text-sm truncate">{kat.fields.kategoriename || '—'}</span>
                          <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
                        </div>
                        {kat.fields.themenbereich && (
                          <p className="text-xs text-muted-foreground truncate mt-0.5">{kat.fields.themenbereich.label}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`text-xs px-1.5 py-0.5 rounded-md font-medium ${
                          isSelected ? 'bg-background/30 text-current' : 'bg-muted text-muted-foreground'
                        }`}>
                          {count}
                        </span>
                        <div className="flex items-center gap-0.5" onClick={e => e.stopPropagation()}>
                          <button
                            className="p-1 rounded-lg hover:bg-background/60 text-muted-foreground hover:text-foreground transition-colors"
                            onClick={() => { setEditKategorie(kat); setKategorieDialogOpen(true); }}
                            title="Bearbeiten"
                          >
                            <IconPencil size={13} />
                          </button>
                          <button
                            className="p-1 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                            onClick={() => setDeleteKategorie(kat)}
                            title="Löschen"
                          >
                            <IconTrash size={13} />
                          </button>
                        </div>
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
        <div className="lg:col-span-3 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-semibold text-foreground text-base truncate">
                {selectedKategorie
                  ? <><span className="mr-1">{selectedKategorie.fields.icon_emoji || '📁'}</span>{selectedKategorie.fields.kategoriename}</>
                  : 'Alle Ressourcen'}
              </h2>
              {selectedKategorie && (
                <button
                  onClick={() => setSelectedKategorie(null)}
                  className="p-0.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  title="Filter aufheben"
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
              <span className="hidden sm:inline">Neue Ressource</span>
              <span className="sm:hidden">Neu</span>
            </Button>
          </div>

          <div className="relative">
            <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
            <Input
              placeholder="Ressourcen durchsuchen..."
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
                    ? 'Keine Ressourcen für diese Suche gefunden.'
                    : selectedKategorie
                    ? 'Noch keine Ressourcen in dieser Kategorie.'
                    : 'Noch keine Ressourcen vorhanden.'}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setEditRessource(null); setRessourceDialogOpen(true); }}
                >
                  <IconPlus size={14} className="mr-1" /> Erste Ressource hinzufügen
                </Button>
              </div>
            ) : (
              filteredRessourcen.map(res => {
                const stars = BEWERTUNG_STARS[res.fields.bewertung?.key ?? ''] ?? 0;
                const assignedKatId = categoryAssignments[res.record_id];
                const assignedKat = assignedKatId ? kategorien.find(k => k.record_id === assignedKatId) : null;
                const assignedFarbe = assignedKat?.fields.farbe?.key ?? 'blau';

                return (
                  <div key={res.record_id} className="bg-card border border-border rounded-xl p-3 hover:border-primary/30 hover:bg-accent/20 transition-all">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-lg shrink-0 mt-0.5">{res.fields.ressourcentyp?.label?.split(' ')[0] ?? '📄'}</span>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm truncate">{res.fields.ressource_titel || '—'}</span>
                          {res.fields.kostenlos && (
                            <Badge variant="secondary" className="text-xs px-1.5 py-0 shrink-0 bg-green-500/10 text-green-700 border-green-500/20">
                              Kostenlos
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

                        {/* Kategorie-Zuordnung */}
                        <div className="flex items-center gap-1.5 pt-1" onClick={e => e.stopPropagation()}>
                          <IconTag size={11} className="text-muted-foreground shrink-0" />
                          {assignedKat ? (
                            <span className={`inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-md border font-medium ${FARBE_CLASSES[assignedFarbe] ?? FARBE_CLASSES.blau}`}>
                              {assignedKat.fields.icon_emoji} {assignedKat.fields.kategoriename}
                            </span>
                          ) : null}
                          <Select
                            value={assignedKatId ?? 'none'}
                            onValueChange={v => assignCategory(res.record_id, v === 'none' ? null : v)}
                          >
                            <SelectTrigger className="h-5 text-xs border-dashed border-muted-foreground/40 bg-transparent px-1.5 shadow-none hover:border-primary/50 w-auto min-w-0">
                              <SelectValue placeholder={assignedKat ? 'Ändern' : 'Kategorie zuweisen'} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">— Keine Kategorie</SelectItem>
                              {kategorien.map(kat => (
                                <SelectItem key={kat.record_id} value={kat.record_id}>
                                  {kat.fields.icon_emoji || '📁'} {kat.fields.kategoriename}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {res.fields.ressource_url && (
                          <a
                            href={res.fields.ressource_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                            title="Link öffnen"
                            onClick={e => e.stopPropagation()}
                          >
                            <IconExternalLink size={13} />
                          </a>
                        )}
                        <button
                          className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                          onClick={() => { setEditRessource(res); setRessourceDialogOpen(true); }}
                          title="Bearbeiten"
                        >
                          <IconPencil size={13} />
                        </button>
                        <button
                          className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          onClick={() => setDeleteRessource(res)}
                          title="Löschen"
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
        enablePhotoScan={AI_PHOTO_SCAN['RessourcenLinks']}
      />

      {/* Confirm Dialogs */}
      <ConfirmDialog
        open={!!deleteKategorie}
        title="Kategorie löschen"
        description={`Soll "${deleteKategorie?.fields.kategoriename}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteKategorie}
        onClose={() => setDeleteKategorie(null)}
      />
      <ConfirmDialog
        open={!!deleteRessource}
        title="Ressource löschen"
        description={`Soll "${deleteRessource?.fields.ressource_titel}" wirklich gelöscht werden?`}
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
    setRepairStatus('Reparatur wird gestartet...');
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
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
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
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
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
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
