import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import type { RessourcenLinks, Kategorien } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { IconArrowLeft, IconTrash } from '@tabler/icons-react';
import {
  RecordView, RecordHeader, RecordKeyFacts, RecordSection, RecordField,
  RecordAttachments, RecordViewSkeleton, RecordViewEmpty,
} from '@/components/widgets/RecordView';
import { RessourcenLinksDialog } from '@/components/dialogs/RessourcenLinksDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { formEnhancements } from '@/config/form-enhancements/RessourcenLinks';
import { evalComputed } from '@/config/form-enhancements/types';

export default function RessourcenLinksDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<RessourcenLinks | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [kategorienList, setKategorienList] = useState<Kategorien[]>([]);

  useEffect(() => { loadData(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);

  async function loadData() {
    setLoading(true);
    try {
      const [mainData, kategorienData] = await Promise.all([
        LivingAppsService.getRessourcenLinks(),
        LivingAppsService.getKategorien(),
      ]);
      setKategorienList(kategorienData);
      setRecord(mainData.find(r => r.record_id === id) ?? null);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(fields: RessourcenLinks['fields']) {
    if (!record) return;
    await LivingAppsService.updateRessourcenLink(record.record_id, fields);
    await loadData();
    setEditing(false);
  }

  async function handleDelete() {
    if (!record) return;
    await LivingAppsService.deleteRessourcenLink(record.record_id);
    setDeleteOpen(false);
    navigate('/ressourcen-links');
  }

  function getKategorienDisplayName(url?: unknown) {
    if (!url) return '—';
    const refId = extractRecordId(url);
    return kategorienList.find(r => r.record_id === refId)?.fields.kategoriename ?? '—';
  }

  if (loading) {
    return <RecordViewSkeleton />;
  }

  if (!record) {
    return (
      <RecordViewEmpty
        title="Eintrag nicht gefunden"
        action={
          <Button variant="ghost" onClick={() => navigate('/ressourcen-links')}>
            <IconArrowLeft className="h-4 w-4 mr-1.5" />
            Zurück
          </Button>
        }
      />
    );
  }

  return (
    <RecordView
      onBack={() => navigate('/ressourcen-links')}
      onEdit={() => setEditing(true)}
      backLabel="Zurück"
      editLabel="Bearbeiten"
    >
      <RecordHeader title={record.fields.ressource_titel ?? 'Ressourcen & Links'} />

      {(() => {
        const lookupLists: Record<string, unknown> = {
          ressource_kategorie: kategorienList,
        };
        const fmtComputed = (k: string, n: number) =>
          /(?:kosten|preis|betrag|gesamt|netto|brutto|summe|mwst|rabatt|anzahlung|umsatz|saldo)/i.test(k)
            ? n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
        const computedFacts = Object.entries(formEnhancements.computed)
          .map(([key, formula]) => {
            const v = evalComputed(formula, record!.fields as Record<string, unknown>, { lookupLists });
            return v != null
              ? { label: key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' '), value: fmtComputed(key, v) }
              : null;
          })
          .filter((f): f is { label: string; value: string } => f !== null);
        return computedFacts.length > 0 ? <RecordKeyFacts items={computedFacts} /> : null;
      })()}

      <RecordSection title="Details" cols={2}>
        <RecordField label="URL zur Ressource-Datei" value={record.fields.ressource_datei_url} format="url" />
        <RecordField label="Kategorie auswählen" value={getKategorienDisplayName(record.fields.ressource_kategorie)} format="text" />
        <RecordField label="Titel der Ressource" value={record.fields.ressource_titel} format="text" />
        <RecordField label="Ressourcentyp" value={record.fields.ressourcentyp} format="pill" />
        <RecordField label="URL / Link" value={record.fields.ressource_url} format="url" />
        <RecordField label="Autor / Quelle" value={record.fields.autor_quelle} format="text" />
        <RecordField label="Sprache" value={record.fields.sprache} format="pill" />
        <RecordField label="Qualitätsbewertung" value={record.fields.bewertung} format="pill" />
        <RecordField label="Kostenlos verfügbar" value={record.fields.kostenlos} format="bool" />
        <RecordField label="Kurzbeschreibung der Ressource" value={record.fields.beschreibung_ressource} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.RESSOURCEN_LINKS} recordId={record.record_id} />

      <div className="flex justify-end pt-2">
        <Button variant="ghost" onClick={() => setDeleteOpen(true)} className="text-destructive hover:text-destructive">
          <IconTrash className="h-4 w-4 mr-1.5" />
          Löschen
        </Button>
      </div>

      <RessourcenLinksDialog
        open={editing}
        onClose={() => setEditing(false)}
        onSubmit={handleUpdate}
        defaultValues={record.fields}
        recordId={record.record_id}
        kategorienList={kategorienList}
        enablePhotoScan={AI_PHOTO_SCAN['RessourcenLinks']}
        enablePhotoLocation={AI_PHOTO_LOCATION['RessourcenLinks']}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Ressourcen & Links löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />
    </RecordView>
  );
}
