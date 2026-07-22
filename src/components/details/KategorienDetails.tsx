import type { Kategorien, RessourcenLinks } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { SatelliteSection } from '@/components/SatelliteSection';

export interface KategorienDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Kategorien;
  /** 1:N „Ressourcen & Links": VOLLE Liste — der Block filtert auf diesen Record. */
  ressourcenLinksList: RessourcenLinks[];
  /** Zeilen-Klick → overlay.push auf das RessourcenLinks-Detail (nie der Edit-Dialog). */
  onOpenRessourcenLinks: (record: RessourcenLinks) => void;
  /** Kontextuelles „+": öffnet den RessourcenLinks-Dialog mit diesem Record vorgesetzt. */
  onAddRessourcenLinks: () => void;
}

export function KategorienDetails({
  record,
  ressourcenLinksList,
  onOpenRessourcenLinks,
  onAddRessourcenLinks,
}: KategorienDetailsProps) {
  return (
    <>
      <RecordSection title="Details" cols={2}>
        <RecordField label="Datei zur Kategorie hochladen" className="md:col-span-2">
          {record.fields.kategorie_datei ? (
            <MediaThumbnail src={record.fields.kategorie_datei as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label="Kategoriename" value={record.fields.kategoriename} format="text" />
        <RecordField label="Themenbereich" value={record.fields.themenbereich} format="pill" />
        <RecordField label="Farbe (zur visuellen Kennzeichnung)" value={record.fields.farbe} format="pill" />
        <RecordField label="Icon / Emoji" value={record.fields.icon_emoji} format="text" />
        <RecordField label="Beschreibung der Kategorie" value={record.fields.beschreibung_kategorie} format="longtext" className="md:col-span-2" />
        <RecordField label="URL zur Kategorie-Datei" value={record.fields.kategorie_datei_url} format="url" />
      </RecordSection>

      <SatelliteSection
        title="Ressourcen & Links"
        items={ressourcenLinksList.filter(r => extractRecordId(r.fields.ressource_kategorie) === record.record_id)}
        map={r => ({ name: r.fields.ressource_titel ?? 'Ressourcen & Links', meta: undefined })}
        onOpen={onOpenRessourcenLinks}
        onAdd={onAddRessourcenLinks}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.KATEGORIEN} recordId={record.record_id} />
    </>
  );
}
