import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface RessourcenLinks {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    ressource_datei_url?: string;
    ressource_datei?: string;
    ressource_kategorie?: RecordUrl; // applookup -> URL zu 'Kategorien' Record
    ressource_titel?: string;
    ressourcentyp?: LookupValue;
    ressource_url?: string;
    autor_quelle?: string;
    sprache?: LookupValue;
    bewertung?: LookupValue;
    kostenlos?: boolean;
    beschreibung_ressource?: string;
  };
}

export interface Kategorien {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    kategorie_datei?: string;
    kategoriename?: string;
    themenbereich?: LookupValue;
    farbe?: LookupValue;
    icon_emoji?: string;
    beschreibung_kategorie?: string;
    kategorie_datei_url?: string;
  };
}

export const APP_IDS = {
  RESSOURCEN_LINKS: '69f06f42d4cb624f8b27035e',
  KATEGORIEN: '69f06f3e3a813fc677f868d1',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'ressourcen_links': {
    ressourcentyp: [{ key: "artikel", get label() { return lookupLabel('ressourcen_links', 'ressourcentyp', "artikel") ?? "📄 Artikel"; } }, { key: "video", get label() { return lookupLabel('ressourcen_links', 'ressourcentyp', "video") ?? "🎥 Video"; } }, { key: "buch", get label() { return lookupLabel('ressourcen_links', 'ressourcentyp', "buch") ?? "📘 Buch"; } }, { key: "website", get label() { return lookupLabel('ressourcen_links', 'ressourcentyp', "website") ?? "🌐 Website"; } }, { key: "paper", get label() { return lookupLabel('ressourcen_links', 'ressourcentyp', "paper") ?? "📑 Paper / Studie"; } }, { key: "kurs", get label() { return lookupLabel('ressourcen_links', 'ressourcentyp', "kurs") ?? "🎓 Online-Kurs"; } }, { key: "podcast", get label() { return lookupLabel('ressourcen_links', 'ressourcentyp', "podcast") ?? "🎙️ Podcast"; } }],
    sprache: [{ key: "deutsch", get label() { return lookupLabel('ressourcen_links', 'sprache', "deutsch") ?? "🇩🇪 Deutsch"; } }, { key: "englisch", get label() { return lookupLabel('ressourcen_links', 'sprache', "englisch") ?? "🇬🇧 Englisch"; } }, { key: "andere", get label() { return lookupLabel('ressourcen_links', 'sprache', "andere") ?? "🌍 Andere"; } }],
    bewertung: [{ key: "grundlegend", get label() { return lookupLabel('ressourcen_links', 'bewertung', "grundlegend") ?? "⭐ Grundlegend – guter Einstieg"; } }, { key: "empfehlenswert", get label() { return lookupLabel('ressourcen_links', 'bewertung', "empfehlenswert") ?? "⭐⭐ Empfehlenswert – solide Vertiefung"; } }, { key: "hervorragend", get label() { return lookupLabel('ressourcen_links', 'bewertung', "hervorragend") ?? "⭐⭐⭐ Hervorragend – Pflichtlektüre"; } }],
  },
  'kategorien': {
    themenbereich: [{ key: "grundlagen", get label() { return lookupLabel('kategorien', 'themenbereich', "grundlagen") ?? "Grundlagen & Theorie"; } }, { key: "methoden", get label() { return lookupLabel('kategorien', 'themenbereich', "methoden") ?? "Methoden & Algorithmen"; } }, { key: "anwendungen", get label() { return lookupLabel('kategorien', 'themenbereich', "anwendungen") ?? "Anwendungsgebiete"; } }, { key: "ethik", get label() { return lookupLabel('kategorien', 'themenbereich', "ethik") ?? "Ethik & Gesellschaft"; } }, { key: "infrastruktur", get label() { return lookupLabel('kategorien', 'themenbereich', "infrastruktur") ?? "Infrastruktur & Tools"; } }, { key: "daten", get label() { return lookupLabel('kategorien', 'themenbereich', "daten") ?? "Daten & Datenverarbeitung"; } }, { key: "uebersichten", get label() { return lookupLabel('kategorien', 'themenbereich', "uebersichten") ?? "Übersichten"; } }, { key: "empfehlungen", get label() { return lookupLabel('kategorien', 'themenbereich', "empfehlungen") ?? "Empfehlungen"; } }, { key: "presse_artikel", get label() { return lookupLabel('kategorien', 'themenbereich', "presse_artikel") ?? "Presse Artikel"; } }],
    farbe: [{ key: "blau", get label() { return lookupLabel('kategorien', 'farbe', "blau") ?? "🔵 Blau"; } }, { key: "gruen", get label() { return lookupLabel('kategorien', 'farbe', "gruen") ?? "🟢 Grün"; } }, { key: "orange", get label() { return lookupLabel('kategorien', 'farbe', "orange") ?? "🟠 Orange"; } }, { key: "rot", get label() { return lookupLabel('kategorien', 'farbe', "rot") ?? "🔴 Rot"; } }, { key: "lila", get label() { return lookupLabel('kategorien', 'farbe', "lila") ?? "🟣 Lila"; } }, { key: "gelb", get label() { return lookupLabel('kategorien', 'farbe', "gelb") ?? "🟡 Gelb"; } }, { key: "flamingo", get label() { return lookupLabel('kategorien', 'farbe', "flamingo") ?? "⚪️ Grau"; } }, { key: "braun", get label() { return lookupLabel('kategorien', 'farbe', "braun") ?? "🟤 Braun"; } }, { key: "blauer_diamant", get label() { return lookupLabel('kategorien', 'farbe', "blauer_diamant") ?? " 🔷  Blauer Diamant"; } }, { key: "tuerkis", get label() { return lookupLabel('kategorien', 'farbe', "tuerkis") ?? "🩵 Türkis"; } }, { key: "schwarzes_hersz", get label() { return lookupLabel('kategorien', 'farbe', "schwarzes_hersz") ?? "🖤 Schwarzes Herz"; } }, { key: "rotes_dreieck", get label() { return lookupLabel('kategorien', 'farbe', "rotes_dreieck") ?? "🔺Rotes Dreieck"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'ressourcen_links': {
    'ressource_datei_url': 'string/url',
    'ressource_datei': 'file',
    'ressource_kategorie': 'applookup/select',
    'ressource_titel': 'string/text',
    'ressourcentyp': 'lookup/select',
    'ressource_url': 'string/url',
    'autor_quelle': 'string/text',
    'sprache': 'lookup/radio',
    'bewertung': 'lookup/radio',
    'kostenlos': 'bool',
    'beschreibung_ressource': 'string/textarea',
  },
  'kategorien': {
    'kategorie_datei': 'file',
    'kategoriename': 'string/text',
    'themenbereich': 'lookup/select',
    'farbe': 'lookup/radio',
    'icon_emoji': 'string/text',
    'beschreibung_kategorie': 'string/textarea',
    'kategorie_datei_url': 'string/url',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

// Aliases for the pre-0.0.279 app keys (see 4c).
LOOKUP_OPTIONS['ressourcen_&_links'] = LOOKUP_OPTIONS['ressourcen_links'];
FIELD_TYPES['ressourcen_&_links'] = FIELD_TYPES['ressourcen_links'];

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateRessourcenLinks = StripLookup<RessourcenLinks['fields']>;
export type CreateKategorien = StripLookup<Kategorien['fields']>;