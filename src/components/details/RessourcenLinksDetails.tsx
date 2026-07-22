import type { RessourcenLinks, Kategorien } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';

export interface RessourcenLinksDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: RessourcenLinks;
  /** N:1-Ziel „Kategorien": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  kategorienList: Kategorien[];
  /** Klick auf die Kategorien-Relation → overlay.push auf dessen Detail. */
  onOpenKategorien?: (record: Kategorien) => void;
}

export function RessourcenLinksDetails({
  record,
  kategorienList,
  onOpenKategorien,
}: RessourcenLinksDetailsProps) {
  const ressource_kategorieTarget = kategorienList.find(r => r.record_id === extractRecordId(record.fields.ressource_kategorie));
  return (
    <>
      <RecordSection title="Details" cols={2}>
        <RecordField label="URL zur Ressource-Datei" value={record.fields.ressource_datei_url} format="url" />
        <RecordField label="Datei zur Ressource hochladen" className="md:col-span-2">
          {record.fields.ressource_datei ? (
            <MediaThumbnail src={record.fields.ressource_datei as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label="Titel der Ressource" value={record.fields.ressource_titel} format="text" />
        <RecordField label="Ressourcentyp" value={record.fields.ressourcentyp} format="pill" />
        <RecordField label="URL / Link" value={record.fields.ressource_url} format="url" />
        <RecordField label="Autor / Quelle" value={record.fields.autor_quelle} format="text" />
        <RecordField label="Sprache" value={record.fields.sprache} format="pill" />
        <RecordField label="Qualitätsbewertung" value={record.fields.bewertung} format="pill" />
        <RecordField label="Kostenlos verfügbar" value={record.fields.kostenlos} format="bool" />
        <RecordField label="Kurzbeschreibung der Ressource" value={record.fields.beschreibung_ressource} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title="Verknüpft" cols={1}>
        <RecordRelation
          label="Kategorie auswählen"
          name={ressource_kategorieTarget?.fields.kategoriename ?? '—'}
          meta={[ressource_kategorieTarget?.fields.icon_emoji].filter(Boolean).join(' · ') || undefined}
          onClick={ressource_kategorieTarget && onOpenKategorien ? () => onOpenKategorien!(ressource_kategorieTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.RESSOURCEN_LINKS} recordId={record.record_id} />
    </>
  );
}
