import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { lookupKey } from '@/lib/formatters';
import { tx } from '@/i18n';

// Empty PROXY_BASE → relative URLs (dashboard and form-proxy share the domain).
const PROXY_BASE = '';
const APP_ID = '69f06f42d4cb624f8b27035e';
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

export default function PublicFormRessourcenLinks() {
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
          <h1 className="text-2xl font-bold text-foreground">{tx('Ressourcen & Links — Formular')}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 bg-card rounded-xl border border-border p-6 shadow-md">
          <div className="space-y-2">
            <Label htmlFor="ressource_datei_url">{tx('URL zur Ressource-Datei')}</Label>
            <Input
              id="ressource_datei_url"
              value={fields.ressource_datei_url ?? ''}
              onChange={e => setFields(f => ({ ...f, ressource_datei_url: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ressource_titel">{tx('Titel der Ressource *')}</Label>
            <Input
              id="ressource_titel"
              placeholder=""
              value={fields.ressource_titel ?? ''}
              onChange={e => setFields(f => ({ ...f, ressource_titel: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ressourcentyp">{tx('Ressourcentyp *')}</Label>
            <Select
              value={lookupKey(fields.ressourcentyp) ?? ''}
              onValueChange={v => setFields(f => ({ ...f, ressourcentyp: v === 'none' ? undefined : v as any }))}
            >
              <SelectTrigger id="ressourcentyp" className="max-sm:h-11"><SelectValue placeholder="" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                <SelectItem value="artikel">{tx('📄 Artikel')}</SelectItem>
                <SelectItem value="video">{tx('🎥 Video')}</SelectItem>
                <SelectItem value="buch">{tx('📘 Buch')}</SelectItem>
                <SelectItem value="website">{tx('🌐 Website')}</SelectItem>
                <SelectItem value="paper">{tx('📑 Paper / Studie')}</SelectItem>
                <SelectItem value="kurs">{tx('🎓 Online-Kurs')}</SelectItem>
                <SelectItem value="podcast">{tx('🎙️ Podcast')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ressource_url">{tx('URL / Link')}</Label>
            <Input
              id="ressource_url"
              value={fields.ressource_url ?? ''}
              onChange={e => setFields(f => ({ ...f, ressource_url: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="autor_quelle">{tx('Autor / Quelle')}</Label>
            <Input
              id="autor_quelle"
              placeholder=""
              value={fields.autor_quelle ?? ''}
              onChange={e => setFields(f => ({ ...f, autor_quelle: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sprache">{tx('Sprache')}</Label>
            <div role="radiogroup" className="flex flex-wrap gap-1.5">
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.sprache) === 'deutsch'}
                onClick={() => setFields(f => ({ ...f, sprache: (lookupKey(f.sprache) === 'deutsch' ? undefined : 'deutsch') as any }))}
                className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.sprache) === 'deutsch'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                {tx('🇩🇪 Deutsch')}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.sprache) === 'englisch'}
                onClick={() => setFields(f => ({ ...f, sprache: (lookupKey(f.sprache) === 'englisch' ? undefined : 'englisch') as any }))}
                className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.sprache) === 'englisch'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                {tx('🇬🇧 Englisch')}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.sprache) === 'andere'}
                onClick={() => setFields(f => ({ ...f, sprache: (lookupKey(f.sprache) === 'andere' ? undefined : 'andere') as any }))}
                className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.sprache) === 'andere'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                {tx('🌍 Andere')}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="bewertung">{tx('Qualitätsbewertung')}</Label>
            <div role="radiogroup" className="flex flex-wrap gap-1.5">
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.bewertung) === 'grundlegend'}
                onClick={() => setFields(f => ({ ...f, bewertung: (lookupKey(f.bewertung) === 'grundlegend' ? undefined : 'grundlegend') as any }))}
                className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.bewertung) === 'grundlegend'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                {tx('⭐ Grundlegend – guter Einstieg')}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.bewertung) === 'empfehlenswert'}
                onClick={() => setFields(f => ({ ...f, bewertung: (lookupKey(f.bewertung) === 'empfehlenswert' ? undefined : 'empfehlenswert') as any }))}
                className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.bewertung) === 'empfehlenswert'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                {tx('⭐⭐ Empfehlenswert – solide Vertiefung')}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={lookupKey(fields.bewertung) === 'hervorragend'}
                onClick={() => setFields(f => ({ ...f, bewertung: (lookupKey(f.bewertung) === 'hervorragend' ? undefined : 'hervorragend') as any }))}
                className={`inline-flex items-center justify-center min-h-9 max-sm:min-h-11 max-sm:px-4 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  lookupKey(fields.bewertung) === 'hervorragend'
                    ? 'bg-foreground text-background border-foreground'
                    : 'bg-background text-foreground border-input hover:bg-accent'
                }`}
              >
                {tx('⭐⭐⭐ Hervorragend – Pflichtlektüre')}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="kostenlos">{tx('Kostenlos verfügbar')}</Label>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="kostenlos"
                checked={!!fields.kostenlos}
                onCheckedChange={(v) => setFields(f => ({ ...f, kostenlos: !!v }))}
              />
              <Label htmlFor="kostenlos" className="font-normal">{tx('Kostenlos verfügbar')}</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="beschreibung_ressource">{tx('Kurzbeschreibung der Ressource')}</Label>
            <Textarea
              id="beschreibung_ressource"
              placeholder=""
              value={fields.beschreibung_ressource ?? ''}
              onChange={e => setFields(f => ({ ...f, beschreibung_ressource: e.target.value }))}
              rows={3}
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
