import type { RessourcenLinks, Kategorien } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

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
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const ressource_kategorieTarget = kategorienList.find(r => r.record_id === extractRecordId(record.fields.ressource_kategorie));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('ressourcen_links', 'ressource_datei_url')} value={record.fields.ressource_datei_url} format="url" />
        <RecordField label={fieldLabel('ressourcen_links', 'ressource_datei')} className="md:col-span-2">
          {record.fields.ressource_datei ? (
            <MediaThumbnail src={record.fields.ressource_datei as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('ressourcen_links', 'autor_quelle')} value={record.fields.autor_quelle} format="text" />
        <RecordField label={fieldLabel('ressourcen_links', 'ressource_titel')} value={record.fields.ressource_titel} format="text" />
        <RecordField label={fieldLabel('ressourcen_links', 'ressourcentyp')} value={record.fields.ressourcentyp} format="pill" />
        <RecordField label={fieldLabel('ressourcen_links', 'ressource_url')} value={record.fields.ressource_url} format="url" />
        <RecordField label={fieldLabel('ressourcen_links', 'sprache')} value={record.fields.sprache} format="pill" />
        <RecordField label={fieldLabel('ressourcen_links', 'bewertung')} value={record.fields.bewertung} format="pill" />
        <RecordField label={fieldLabel('ressourcen_links', 'kostenlos')} value={record.fields.kostenlos} format="bool" />
        <RecordField label={fieldLabel('ressourcen_links', 'beschreibung_ressource')} value={record.fields.beschreibung_ressource} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('ressourcen_links', 'ressource_kategorie')}
          name={ressource_kategorieTarget ? (displayNameOf('kategorien', ressource_kategorieTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[ressource_kategorieTarget?.fields.icon_emoji].filter(Boolean).join(' · ') || undefined}
          onClick={ressource_kategorieTarget && onOpenKategorien ? () => onOpenKategorien!(ressource_kategorieTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.RESSOURCEN_LINKS} recordId={record.record_id} readOnly={!perms.canWrite('ressourcen_links')} />
    </>
  );
}
