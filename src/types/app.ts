// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Kategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategoriename?: string;
    themenbereich?: LookupValue;
    farbe?: LookupValue;
    icon_emoji?: string;
    beschreibung_kategorie?: string;
  };
}

export interface RessourcenLinks {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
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

export const APP_IDS = {
  KATEGORIEN: '69f06f3e3a813fc677f868d1',
  RESSOURCEN_LINKS: '69f06f42d4cb624f8b27035e',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'kategorien': {
    themenbereich: [{ key: "grundlagen", label: "Grundlagen & Theorie" }, { key: "methoden", label: "Methoden & Algorithmen" }, { key: "anwendungen", label: "Anwendungsgebiete" }, { key: "ethik", label: "Ethik & Gesellschaft" }, { key: "infrastruktur", label: "Infrastruktur & Tools" }, { key: "daten", label: "Daten & Datenverarbeitung" }],
    farbe: [{ key: "blau", label: "🔵 Blau" }, { key: "gruen", label: "🟢 Grün" }, { key: "orange", label: "🟠 Orange" }, { key: "rot", label: "🔴 Rot" }, { key: "lila", label: "🟣 Lila" }, { key: "tuerkis", label: "🩵 Türkis" }, { key: "gelb", label: "🟡 Gelb" }],
  },
  'ressourcen_&_links': {
    ressourcentyp: [{ key: "artikel", label: "📄 Artikel" }, { key: "video", label: "🎥 Video" }, { key: "buch", label: "📘 Buch" }, { key: "website", label: "🌐 Website" }, { key: "paper", label: "📑 Paper / Studie" }, { key: "kurs", label: "🎓 Online-Kurs" }, { key: "podcast", label: "🎙️ Podcast" }],
    sprache: [{ key: "deutsch", label: "🇩🇪 Deutsch" }, { key: "englisch", label: "🇬🇧 Englisch" }, { key: "andere", label: "🌍 Andere" }],
    bewertung: [{ key: "grundlegend", label: "⭐ Grundlegend – guter Einstieg" }, { key: "empfehlenswert", label: "⭐⭐ Empfehlenswert – solide Vertiefung" }, { key: "hervorragend", label: "⭐⭐⭐ Hervorragend – Pflichtlektüre" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kategorien': {
    'kategoriename': 'string/text',
    'themenbereich': 'lookup/select',
    'farbe': 'lookup/radio',
    'icon_emoji': 'string/text',
    'beschreibung_kategorie': 'string/textarea',
  },
  'ressourcen_&_links': {
    'ressource_titel': 'string/text',
    'ressourcentyp': 'lookup/select',
    'ressource_url': 'string/url',
    'autor_quelle': 'string/text',
    'sprache': 'lookup/radio',
    'bewertung': 'lookup/radio',
    'kostenlos': 'bool',
    'beschreibung_ressource': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKategorien = StripLookup<Kategorien['fields']>;
export type CreateRessourcenLinks = StripLookup<RessourcenLinks['fields']>;