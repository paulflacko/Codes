// QR-Vorlagen: erzeugen aus Formularfeldern den Text (Payload), der im QR-Code steht.
// Reine Funktionen ohne DOM – dadurch gut testbar.

export type FieldType = 'text' | 'textarea' | 'url' | 'email' | 'tel' | 'number' | 'select' | 'checkbox' | 'datetime-local' | 'date';

export interface Field {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
  default?: string;
}

export type Values = Record<string, string>;

export interface QrTemplate {
  id: string;
  label: string;
  fields: Field[];
  /** Fehlerkorrektur, die die Vorlage vorschreibt (z. B. GiroCode: M). */
  eclevel?: 'L' | 'M' | 'Q' | 'H';
  /** Liefert den Payload oder wirft einen Error mit verständlicher Meldung. */
  build(values: Values): string;
}

export class ValidationError extends Error {}

const v = (values: Values, key: string) => (values[key] ?? '').trim();

function requireFields(values: Values, fields: Field[]) {
  const missing = fields.filter((f) => f.required && !v(values, f.key)).map((f) => f.label);
  if (missing.length) throw new ValidationError(`Bitte ausfüllen: ${missing.join(', ')}`);
}

/** Escaping für WLAN-QR-Codes (MECARD-Syntax): \ ; , : " */
export function escapeWifi(s: string): string {
  return s.replace(/([\\;,:"])/g, '\\$1');
}

/** Escaping für vCard 3.0 */
export function escapeVcard(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

/** Prüft eine IBAN per Mod-97-Verfahren (ISO 13616). */
export function isValidIban(raw: string): boolean {
  const iban = raw.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const digits = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55);
    for (const d of digits) remainder = (remainder * 10 + Number(d)) % 97;
  }
  return remainder === 1;
}

/** Formatiert einen Betrag ("12,5" oder "12.50") nach EPC-Vorgabe: "EUR12.5". */
export function epcAmount(raw: string): string {
  if (!raw.trim()) return '';
  const n = Number(raw.replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0.01 || n > 999999999.99) {
    throw new ValidationError('Betrag muss zwischen 0,01 und 999.999.999,99 € liegen.');
  }
  return 'EUR' + String(Math.round(n * 100) / 100);
}

const textTpl: QrTemplate = {
  id: 'text',
  label: 'Text',
  fields: [{ key: 'text', label: 'Text', type: 'textarea', required: true, placeholder: 'Beliebiger Text' }],
  build(values) {
    requireFields(values, this.fields);
    return values.text ?? '';
  },
};

const urlTpl: QrTemplate = {
  id: 'url',
  label: 'Link',
  fields: [{ key: 'url', label: 'Adresse (URL)', type: 'url', required: true, placeholder: 'https://example.com' }],
  build(values) {
    requireFields(values, this.fields);
    const url = v(values, 'url');
    return /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
  },
};

const wifiTpl: QrTemplate = {
  id: 'wifi',
  label: 'WLAN',
  fields: [
    { key: 'ssid', label: 'Netzwerkname (SSID)', type: 'text', required: true },
    {
      key: 'security',
      label: 'Verschlüsselung',
      type: 'select',
      default: 'WPA',
      options: [
        { value: 'WPA', label: 'WPA/WPA2/WPA3' },
        { value: 'WEP', label: 'WEP (veraltet)' },
        { value: 'nopass', label: 'Offen (kein Passwort)' },
      ],
    },
    { key: 'password', label: 'Passwort', type: 'text' },
    { key: 'hidden', label: 'Verstecktes Netzwerk', type: 'checkbox' },
  ],
  build(values) {
    requireFields(values, this.fields);
    const sec = v(values, 'security') || 'WPA';
    const pw = values.password ?? '';
    if (sec !== 'nopass' && !pw) throw new ValidationError('Bitte das WLAN-Passwort eingeben.');
    let s = `WIFI:T:${sec};S:${escapeWifi(values.ssid ?? '')};`;
    if (sec !== 'nopass') s += `P:${escapeWifi(pw)};`;
    if (values.hidden === 'true') s += 'H:true;';
    return s + ';';
  },
};

const vcardTpl: QrTemplate = {
  id: 'vcard',
  label: 'Visitenkarte',
  fields: [
    { key: 'firstName', label: 'Vorname', type: 'text' },
    { key: 'lastName', label: 'Nachname', type: 'text' },
    { key: 'org', label: 'Firma', type: 'text' },
    { key: 'title', label: 'Position', type: 'text' },
    { key: 'mobile', label: 'Mobil', type: 'tel' },
    { key: 'phone', label: 'Telefon geschäftlich', type: 'tel' },
    { key: 'email', label: 'E-Mail', type: 'email' },
    { key: 'url', label: 'Webseite', type: 'url' },
    { key: 'street', label: 'Straße und Nr.', type: 'text' },
    { key: 'zip', label: 'PLZ', type: 'text' },
    { key: 'city', label: 'Ort', type: 'text' },
    { key: 'country', label: 'Land', type: 'text' },
  ],
  build(values) {
    const e = (k: string) => escapeVcard(v(values, k));
    if (!v(values, 'firstName') && !v(values, 'lastName') && !v(values, 'org')) {
      throw new ValidationError('Bitte mindestens Name oder Firma angeben.');
    }
    const fn = [v(values, 'firstName'), v(values, 'lastName')].filter(Boolean).join(' ') || v(values, 'org');
    const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${e('lastName')};${e('firstName')};;;`, `FN:${escapeVcard(fn)}`];
    if (v(values, 'org')) lines.push(`ORG:${e('org')}`);
    if (v(values, 'title')) lines.push(`TITLE:${e('title')}`);
    if (v(values, 'mobile')) lines.push(`TEL;TYPE=CELL:${e('mobile')}`);
    if (v(values, 'phone')) lines.push(`TEL;TYPE=WORK:${e('phone')}`);
    if (v(values, 'email')) lines.push(`EMAIL:${e('email')}`);
    if (v(values, 'url')) lines.push(`URL:${e('url')}`);
    if (v(values, 'street') || v(values, 'city') || v(values, 'zip') || v(values, 'country')) {
      lines.push(`ADR;TYPE=WORK:;;${e('street')};${e('city')};;${e('zip')};${e('country')}`);
    }
    lines.push('END:VCARD');
    return lines.join('\n');
  },
};

const emailTpl: QrTemplate = {
  id: 'email',
  label: 'E-Mail',
  fields: [
    { key: 'to', label: 'Empfänger', type: 'email', required: true },
    { key: 'subject', label: 'Betreff', type: 'text' },
    { key: 'body', label: 'Nachricht', type: 'textarea' },
  ],
  build(values) {
    requireFields(values, this.fields);
    const params = new URLSearchParams();
    if (v(values, 'subject')) params.set('subject', v(values, 'subject'));
    if (v(values, 'body')) params.set('body', values.body ?? '');
    const q = params.toString().replace(/\+/g, '%20');
    return `mailto:${v(values, 'to')}${q ? '?' + q : ''}`;
  },
};

const telTpl: QrTemplate = {
  id: 'tel',
  label: 'Telefon',
  fields: [{ key: 'number', label: 'Telefonnummer', type: 'tel', required: true, placeholder: '+49 170 1234567' }],
  build(values) {
    requireFields(values, this.fields);
    return `tel:${v(values, 'number').replace(/[^\d+]/g, '')}`;
  },
};

const smsTpl: QrTemplate = {
  id: 'sms',
  label: 'SMS',
  fields: [
    { key: 'number', label: 'Telefonnummer', type: 'tel', required: true },
    { key: 'message', label: 'Nachricht', type: 'textarea' },
  ],
  build(values) {
    requireFields(values, this.fields);
    return `SMSTO:${v(values, 'number').replace(/[^\d+]/g, '')}:${values.message ?? ''}`;
  },
};

const geoTpl: QrTemplate = {
  id: 'geo',
  label: 'Standort',
  fields: [
    { key: 'lat', label: 'Breitengrad', type: 'number', required: true, placeholder: '50.3333' },
    { key: 'lng', label: 'Längengrad', type: 'number', required: true, placeholder: '8.7500' },
  ],
  build(values) {
    requireFields(values, this.fields);
    const lat = Number(v(values, 'lat').replace(',', '.'));
    const lng = Number(v(values, 'lng').replace(',', '.'));
    if (!(Math.abs(lat) <= 90)) throw new ValidationError('Breitengrad muss zwischen -90 und 90 liegen.');
    if (!(Math.abs(lng) <= 180)) throw new ValidationError('Längengrad muss zwischen -180 und 180 liegen.');
    return `geo:${lat},${lng}`;
  },
};

/** Escaping für iCalendar-Texte (RFC 5545): \\ ; , und Zeilenumbrüche */
export function escapeIcal(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

/** "2026-12-24T18:00" → "20261224T180000";  "2026-12-24" → "20261224" */
export function icalDate(s: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(s.trim());
  if (!m) throw new ValidationError(`„${s}“ ist kein gültiges Datum.`);
  return m[4] ? `${m[1]}${m[2]}${m[3]}T${m[4]}${m[5]}00` : `${m[1]}${m[2]}${m[3]}`;
}

const nextDay = (ymd: string) => {
  const d = new Date(Date.UTC(Number(ymd.slice(0, 4)), Number(ymd.slice(4, 6)) - 1, Number(ymd.slice(6, 8)) + 1));
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
};

const eventTpl: QrTemplate = {
  id: 'event',
  label: 'Termin',
  fields: [
    { key: 'title', label: 'Titel', type: 'text', required: true, placeholder: 'z. B. Baubesprechung' },
    { key: 'allDay', label: 'Ganztägig', type: 'checkbox' },
    { key: 'start', label: 'Beginn', type: 'datetime-local', required: true },
    { key: 'end', label: 'Ende', type: 'datetime-local' },
    { key: 'location', label: 'Ort', type: 'text' },
    { key: 'description', label: 'Beschreibung', type: 'textarea' },
  ],
  build(values) {
    requireFields(values, this.fields);
    const allDay = values.allDay === 'true';
    const start = v(values, 'start');
    const end = v(values, 'end');
    const lines = ['BEGIN:VEVENT', `SUMMARY:${escapeIcal(v(values, 'title'))}`];
    if (allDay) {
      const s = icalDate(start.slice(0, 10));
      const e = end ? nextDay(icalDate(end.slice(0, 10))) : nextDay(s);
      if (e <= s) throw new ValidationError('Das Ende liegt vor dem Beginn.');
      lines.push(`DTSTART;VALUE=DATE:${s}`, `DTEND;VALUE=DATE:${e}`);
    } else {
      const s = icalDate(start);
      lines.push(`DTSTART:${s}`);
      if (end) {
        const e = icalDate(end);
        if (e <= s) throw new ValidationError('Das Ende liegt vor dem Beginn.');
        lines.push(`DTEND:${e}`);
      }
    }
    if (v(values, 'location')) lines.push(`LOCATION:${escapeIcal(v(values, 'location'))}`);
    if (v(values, 'description')) lines.push(`DESCRIPTION:${escapeIcal(values.description ?? '')}`);
    lines.push('END:VEVENT');
    return lines.join('\n');
  },
};

const mecardTpl: QrTemplate = {
  id: 'mecard',
  label: 'MeCard (kompakt)',
  fields: [
    { key: 'firstName', label: 'Vorname', type: 'text' },
    { key: 'lastName', label: 'Nachname', type: 'text', required: true },
    { key: 'tel', label: 'Telefon', type: 'tel' },
    { key: 'email', label: 'E-Mail', type: 'email' },
    { key: 'url', label: 'Webseite', type: 'url' },
    { key: 'address', label: 'Adresse', type: 'text' },
    { key: 'note', label: 'Notiz', type: 'text' },
  ],
  build(values) {
    requireFields(values, this.fields);
    const e = (k: string) => escapeWifi(v(values, k));
    let s = `MECARD:N:${e('lastName')}${v(values, 'firstName') ? ',' + e('firstName') : ''};`;
    if (v(values, 'tel')) s += `TEL:${v(values, 'tel').replace(/[^\d+]/g, '')};`;
    if (v(values, 'email')) s += `EMAIL:${e('email')};`;
    if (v(values, 'url')) s += `URL:${e('url')};`;
    if (v(values, 'address')) s += `ADR:${e('address')};`;
    if (v(values, 'note')) s += `NOTE:${e('note')};`;
    return s + ';';
  },
};

const giroTpl: QrTemplate = {
  id: 'girocode',
  label: 'GiroCode (Überweisung)',
  eclevel: 'M',
  fields: [
    { key: 'name', label: 'Empfänger', type: 'text', required: true },
    { key: 'iban', label: 'IBAN', type: 'text', required: true, placeholder: 'DE89 3704 0044 0532 0130 00' },
    { key: 'bic', label: 'BIC (optional)', type: 'text' },
    { key: 'amount', label: 'Betrag in € (optional)', type: 'text', placeholder: '12,50' },
    { key: 'purpose', label: 'Verwendungszweck', type: 'text' },
  ],
  build(values) {
    requireFields(values, this.fields);
    const iban = v(values, 'iban').replace(/\s+/g, '').toUpperCase();
    if (!isValidIban(iban)) throw new ValidationError('Die IBAN ist ungültig (Prüfsumme stimmt nicht).');
    const bic = v(values, 'bic').replace(/\s+/g, '').toUpperCase();
    if (bic && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic)) throw new ValidationError('Die BIC ist ungültig.');
    const name = v(values, 'name');
    if (name.length > 70) throw new ValidationError('Empfängername: höchstens 70 Zeichen.');
    const purpose = v(values, 'purpose');
    if (purpose.length > 140) throw new ValidationError('Verwendungszweck: höchstens 140 Zeichen.');
    // EPC069-12, Version 002, UTF-8, SEPA Credit Transfer
    const lines = ['BCD', '002', '1', 'SCT', bic, name, iban, epcAmount(v(values, 'amount')), '', '', purpose];
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    return lines.join('\n');
  },
};

export const templates: QrTemplate[] = [urlTpl, textTpl, wifiTpl, vcardTpl, mecardTpl, emailTpl, telTpl, smsTpl, geoTpl, eventTpl, giroTpl];

export function defaultValues(t: QrTemplate): Values {
  return Object.fromEntries(t.fields.map((f) => [f.key, f.default ?? (f.type === 'checkbox' ? 'false' : '')]));
}
