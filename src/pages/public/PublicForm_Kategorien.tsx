import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { lookupKey } from '@/lib/formatters';
import { tx } from '@/i18n';

// Empty PROXY_BASE → relative URLs (dashboard and form-proxy share the domain).
const PROXY_BASE = '';
const APP_ID = '69f06f3e3a813fc677f868d1';
const SUBMIT_PATH = `/rest/apps/${APP_ID}/records`;
const ALTCHA_SCRIPT_SRC = 'https://cdn.jsdelivr.net/npm/altcha/dist/altcha.min.js';

async function submitPublicForm(fields: Record<string, unknown>, captchaToken: string) {
  const res = await fetch(`${PROXY_BASE}/api${SUBMIT_PATH}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Captcha-Token': captchaToken,
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || tx('Submission failed'));
  }
  return res.json();
}


function cleanFields(fields: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value == null) continue;
    if (typeof value === 'object' && !Array.isArray(value) && 'key' in (value as any)) {
      cleaned[key] = (value as any).key;
    } else if (Array.isArray(value)) {
      cleaned[key] = value.map(item =>
        typeof item === 'object' && item !== null && 'key' in item ? item.key : item
      );
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export default function PublicFormKategorien() {
  const [fields, setFields] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const captchaRef = useRef<HTMLElement | null>(null);

  // Load the ALTCHA web component script once per page.
  useEffect(() => {
    if (document.querySelector(`script[src="${ALTCHA_SCRIPT_SRC}"]`)) return;
    const s = document.createElement('script');
    s.src = ALTCHA_SCRIPT_SRC;
    s.defer = true;
    document.head.appendChild(s);
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    const qIdx = hash.indexOf('?');
    if (qIdx === -1) return;
    const params = new URLSearchParams(hash.slice(qIdx + 1));
    const prefill: Record<string, any> = {};
    params.forEach((value, key) => { prefill[key] = value; });
    if (Object.keys(prefill).length) setFields(prev => ({ ...prefill, ...prev }));
  }, []);

  function readCaptchaToken(): string | null {
    const el = captchaRef.current as any;
    if (!el) return null;
    return el.value || el.getAttribute('value') || null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = readCaptchaToken();
    if (!token) {
      setError(tx('Bitte warte auf die Spam-Prüfung und versuche es erneut.'));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitPublicForm(cleanFields(fields), token);
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || tx('Etwas ist schiefgelaufen. Bitte versuche es erneut.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4 max-w-md">
          <div className="h-16 w-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <svg className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold">{tx('Vielen Dank!')}</h2>
          <p className="text-muted-foreground">{tx('Deine Eingabe wurde erfolgreich übermittelt.')}</p>
          <Button variant="outline" className="mt-4" onClick={() => { setSubmitted(false); setFields({}); }}>
            {tx('Weitere Eingabe')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-foreground">{tx('Kategorien — Formular')}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card rounded-xl border border-border p-6 shadow-md">
          <div className="space-y-2">
            <Label htmlFor="kategoriename">{tx('Kategoriename *')}</Label>
            <Input
              id="kategoriename"
              placeholder=""
              value={fields.kategoriename ?? ''}
              onChange={e => setFields(f => ({ ...f, kategoriename: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="themenbereich">{tx('Themenbereich *')}</Label>
            <Select
              value={lookupKey(fields.themenbereich) ?? ''}
              onValueChange={v => setFields(f => ({ ...f, themenbereich: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="themenbereich" className="max-sm:h-11"><SelectValue placeholder="" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="grundlagen">{tx('Grundlagen & Theorie')}</SelectItem>
                <SelectItem value="methoden">{tx('Methoden & Algorithmen')}</SelectItem>
                <SelectItem value="anwendungen">{tx('Anwendungsgebiete')}</SelectItem>
                <SelectItem value="ethik">{tx('Ethik & Gesellschaft')}</SelectItem>
                <SelectItem value="infrastruktur">{tx('Infrastruktur & Tools')}</SelectItem>
                <SelectItem value="daten">{tx('Daten & Datenverarbeitung')}</SelectItem>
                <SelectItem value="uebersichten">{tx('Übersichten')}</SelectItem>
                <SelectItem value="empfehlungen">{tx('Empfehlungen')}</SelectItem>
                <SelectItem value="presse_artikel">{tx('Presse Artikel')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="farbe">{tx('Farbe (zur visuellen Kennzeichnung) *')}</Label>
            <Select
              value={lookupKey(fields.farbe) ?? ''}
              onValueChange={v => setFields(f => ({ ...f, farbe: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="farbe" className="max-sm:h-11"><SelectValue placeholder="" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="blau">{tx('🔵 Blau')}</SelectItem>
                <SelectItem value="gruen">{tx('🟢 Grün')}</SelectItem>
                <SelectItem value="orange">{tx('🟠 Orange')}</SelectItem>
                <SelectItem value="rot">{tx('🔴 Rot')}</SelectItem>
                <SelectItem value="lila">{tx('🟣 Lila')}</SelectItem>
                <SelectItem value="gelb">{tx('🟡 Gelb')}</SelectItem>
                <SelectItem value="flamingo">{tx('⚪️ Grau')}</SelectItem>
                <SelectItem value="braun">{tx('🟤 Braun')}</SelectItem>
                <SelectItem value="blauer_diamant"> {tx('🔷 Blauer Diamant')}</SelectItem>
                <SelectItem value="tuerkis">{tx('🩵 Türkis')}</SelectItem>
                <SelectItem value="schwarzes_hersz">{tx('🖤 Schwarzes Herz')}</SelectItem>
                <SelectItem value="rotes_dreieck">{tx('🔺Rotes Dreieck')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="icon_emoji">{tx('Icon / Emoji')}</Label>
            <Input
              id="icon_emoji"
              placeholder=""
              value={fields.icon_emoji ?? ''}
              onChange={e => setFields(f => ({ ...f, icon_emoji: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="beschreibung_kategorie">{tx('Beschreibung der Kategorie')}</Label>
            <Textarea
              id="beschreibung_kategorie"
              placeholder=""
              value={fields.beschreibung_kategorie ?? ''}
              onChange={e => setFields(f => ({ ...f, beschreibung_kategorie: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kategorie_datei_url">{tx('URL zur Kategorie-Datei')}</Label>
            <Input
              id="kategorie_datei_url"
              value={fields.kategorie_datei_url ?? ''}
              onChange={e => setFields(f => ({ ...f, kategorie_datei_url: e.target.value }))}
            />
          </div>

          <altcha-widget
            ref={captchaRef as any}
            challengeurl={`${PROXY_BASE}/api/_challenge?path=${encodeURIComponent(SUBMIT_PATH)}`}
            auto="onsubmit"
            hidefooter
          />

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 rounded-lg p-3">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? tx('Wird gesendet...') : tx('Absenden')}
          </Button>
        </form>

        <p className="text-xs text-muted-foreground text-center mt-4">
          {tx('Powered by Klar')}
        </p>
      </div>
    </div>
  );
}
