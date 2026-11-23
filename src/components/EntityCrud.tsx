/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'ressourcenLinks'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.ressourcenLinks.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.ressourcenLinks.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.ressourcenLinks.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.ressourcenLinks              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   ressourcen_links: ressource_datei_url, ressource_datei, ressource_kategorie, autor_quelle, ressource_titel, ressourcentyp, ressource_url, sprache, …  ·  → kategorien
 *   kategorien: kategorie_datei, kategoriename, themenbereich, farbe, icon_emoji, beschreibung_kategorie, kategorie_datei_url  ·  ← ressourcen_links (list + contextual +)
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { RessourcenLinks, Kategorien } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichRessourcenLinks } from '@/lib/enrich';
import type { EnrichedRessourcenLinks } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { RessourcenLinksDialog, type RessourcenLinksDialogDefaults } from '@/components/dialogs/RessourcenLinksDialog';
import { RessourcenLinksDetails } from '@/components/details/RessourcenLinksDetails';
import { KategorienDialog, type KategorienDialogDefaults } from '@/components/dialogs/KategorienDialog';
import { KategorienDetails } from '@/components/details/KategorienDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf } from '@/lib/journey/rules';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'ressourcenLinks'; record: EnrichedRessourcenLinks }
  | { type: 'kategorien'; record: Kategorien };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  ressourcenLinks: EntityCrudApi<RessourcenLinks, RessourcenLinksDialogDefaults>;
  kategorien: EntityCrudApi<Kategorien, KategorienDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { ressourcenLinks: EnrichedRessourcenLinks[]; kategorien: Kategorien[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [ressourcenLinksDialog, setRessourcenLinksDialog] = useState<{ defaults?: RessourcenLinksDialogDefaults; editing?: RessourcenLinks } | null>(null);
  const [kategorienDialog, setKategorienDialog] = useState<{ defaults?: KategorienDialogDefaults; editing?: Kategorien } | null>(null);
  const enrichedRessourcenLinks = useMemo(() => enrichRessourcenLinks(data.ressourcenLinks, { kategorienMap: data.kategorienMap }), [data.ressourcenLinks, data.kategorienMap]);

  function detailRessourcenLinks(record: RessourcenLinks, push = false) {
    const rec = enrichedRessourcenLinks.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'ressourcenLinks', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitRessourcenLinks(fields: RessourcenLinks['fields']) {
    const editing = ressourcenLinksDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setRessourcenLinks(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateRessourcenLink(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('ressourcen_links')} — ${t('crud_updated')}`, async () => {
        data.setRessourcenLinks(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateRessourcenLink(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('ressourcen_links', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createRessourcenLink(fields);
      undoToast(`${appLabel('ressourcen_links')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('ressourcen_links', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailKategorien(record: Kategorien, push = false) {
    const item: OverlayItem = { type: 'kategorien', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitKategorien(fields: Kategorien['fields']) {
    const editing = kategorienDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setKategorien(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateKategorienEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('kategorien')} — ${t('crud_updated')}`, async () => {
        data.setKategorien(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateKategorienEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('kategorien', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createKategorienEntry(fields);
      undoToast(`${appLabel('kategorien')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('kategorien', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <RessourcenLinksDialog
        open={ressourcenLinksDialog !== null}
        onClose={() => setRessourcenLinksDialog(null)}
        onSubmit={submitRessourcenLinks}
        defaultValues={ressourcenLinksDialog?.defaults}
        recordId={ressourcenLinksDialog?.editing?.record_id}
        kategorienList={data.kategorien}
        enablePhotoScan={AI_PHOTO_SCAN['RessourcenLinks']}
        enablePhotoLocation={AI_PHOTO_LOCATION['RessourcenLinks']}
      />
      <KategorienDialog
        open={kategorienDialog !== null}
        onClose={() => setKategorienDialog(null)}
        onSubmit={submitKategorien}
        defaultValues={kategorienDialog?.defaults}
        recordId={kategorienDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Kategorien']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kategorien']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'ressourcenLinks') {
            return (
              <>
                <RecordHeader title={displayNameOf('ressourcen_links', top.record.fields as Record<string, unknown>) || appLabel('ressourcen_links')} subtitle={undefined} />
                <RessourcenLinksDetails
                  record={top.record}
                  kategorienList={data.kategorien}
                  onOpenKategorien={(r) => detailKategorien(r, true)}
                />
              </>
            );
          }
          if (top.type === 'kategorien') {
            return (
              <>
                <RecordHeader title={displayNameOf('kategorien', top.record.fields as Record<string, unknown>) || appLabel('kategorien')} subtitle={undefined} />
                <KategorienDetails
                  record={top.record}
                  ressourcenLinksList={data.ressourcenLinks}
                  onOpenRessourcenLinks={(r) => detailRessourcenLinks(r, true)}
                  onAddRessourcenLinks={perms.canWrite('ressourcen_links') ? () => setRessourcenLinksDialog({ defaults: { ressource_kategorie: createRecordUrl(APP_IDS.KATEGORIEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'ressourcenLinks') return perms.canWrite('ressourcen_links');
          if (top.type === 'kategorien') return perms.canWrite('kategorien');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'ressourcenLinks') setRessourcenLinksDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'kategorien') setKategorienDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    ressourcenLinks: {
      openCreate: (defaults?: RessourcenLinksDialogDefaults) => (perms.canWrite('ressourcen_links') ? setRessourcenLinksDialog({ defaults }) : refuse()),
      openEdit: (record: RessourcenLinks) => (perms.canWrite('ressourcen_links') ? setRessourcenLinksDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: RessourcenLinks) => detailRessourcenLinks(record, false),
      canWrite: perms.canWrite('ressourcen_links'),
    },
    kategorien: {
      openCreate: (defaults?: KategorienDialogDefaults) => (perms.canWrite('kategorien') ? setKategorienDialog({ defaults }) : refuse()),
      openEdit: (record: Kategorien) => (perms.canWrite('kategorien') ? setKategorienDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Kategorien) => detailKategorien(record, false),
      canWrite: perms.canWrite('kategorien'),
    },
    enriched: { ressourcenLinks: enrichedRessourcenLinks, kategorien: data.kategorien },
  };
}
