import type { Kategorien, RessourcenLinks } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface KategorienDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Kategorien;
  /** 1:N „Ressourcen & Links" (ressource_kategorie): VOLLE Liste — der Block filtert auf diesen Record. */
  ressourcenLinksList: RessourcenLinks[];
  /** Zeilen-Klick → overlay.push auf das RessourcenLinks-Detail (nie der Edit-Dialog). */
  onOpenRessourcenLinks: (record: RessourcenLinks) => void;
  /** Kontextuelles „+": öffnet den RessourcenLinks-Dialog mit diesem Record vorgesetzt. */
  onAddRessourcenLinks?: () => void;
}

export function KategorienDetails({
  record,
  ressourcenLinksList,
  onOpenRessourcenLinks,
  onAddRessourcenLinks,
}: KategorienDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('kategorien', 'kategorie_datei')} className="md:col-span-2">
          {record.fields.kategorie_datei ? (
            <MediaThumbnail src={record.fields.kategorie_datei as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('kategorien', 'kategoriename')} value={record.fields.kategoriename} format="text" />
        <RecordField label={fieldLabel('kategorien', 'themenbereich')} value={record.fields.themenbereich} format="pill" />
        <RecordField label={fieldLabel('kategorien', 'farbe')} value={record.fields.farbe} format="pill" />
        <RecordField label={fieldLabel('kategorien', 'icon_emoji')} value={record.fields.icon_emoji} format="text" />
        <RecordField label={fieldLabel('kategorien', 'beschreibung_kategorie')} value={record.fields.beschreibung_kategorie} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('kategorien', 'kategorie_datei_url')} value={record.fields.kategorie_datei_url} format="url" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('ressourcen_links')}
        items={ressourcenLinksList.filter(r => extractRecordId(r.fields.ressource_kategorie) === record.record_id)}
        map={r => ({ name: displayNameOf('ressourcen_links', r.fields as Record<string, unknown>) || appLabel('ressourcen_links'), meta: undefined })}
        onOpen={onOpenRessourcenLinks}
        onAdd={onAddRessourcenLinks}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.KATEGORIEN} recordId={record.record_id} readOnly={!perms.canWrite('kategorien')} />
    </>
  );
}
