// Erkennt, was in einem gescannten Code steckt, und bereitet es lesbar auf.
// Reine Funktionen ohne DOM → testbar.

export type ContentKind = 'url' | 'wifi' | 'vcard' | 'mecard' | 'event' | 'girocode' | 'tel' | 'sms' | 'email' | 'geo' | 'text';

export interface Parsed {
  kind: ContentKind;
  title: string;
  fields: { label: string; value: string; secret?: boolean }[];
  /** Nur http(s)-Links dürfen geöffnet werden */
  url?: string;
  /** Werte für die passende Generator-Vorlage („Im Generator bearbeiten“) */
  template?: { id: string; values: Record<string, string> };
  /** Inhalt als Datei (z. B. Kontakt .vcf, Termin .ics) */
  file?: { name: string; type: string; content: string };
}

/** Zerlegt "WIFI:T:WPA;S:Netz\;1;P:pw;;" unter Beachtung von Escapes in Schlüssel/Wert-Paare. */
export function splitMeFields(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  let key = '';
  let val = '';
  let inKey = true;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '\\' && i + 1 < body.length) {
      (inKey ? (key += body[++i]) : (val += body[++i]));
      continue;
    }
    if (inKey && ch === ':') {
      inKey = false;
      continue;
    }
    if (!inKey && ch === ';') {
      if (key) out[key.toUpperCase()] = out[key.toUpperCase()] ? `${out[key.toUpperCase()]}, ${val}` : val;
      key = '';
      val = '';
      inKey = true;
      continue;
    }
    if (inKey) key += ch;
    else val += ch;
  }
  if (key && !inKey) out[key.toUpperCase()] = val;
  return out;
}

const unescapeIcal = (s: string) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');

/** vCard/iCal-Zeilen lesen (mit Zeilenfaltung), Parameter wie ;TYPE=CELL abtrennen. */
function readLines(text: string): { name: string; params: string; value: string }[] {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\n[ \t]/g, '')
    .split('\n')
    .map((l) => {
      const idx = l.indexOf(':');
      if (idx < 0) return null;
      const [name, ...params] = l.slice(0, idx).split(';');
      return { name: name.toUpperCase(), params: params.join(';').toUpperCase(), value: l.slice(idx + 1) };
    })
    .filter((x): x is { name: string; params: string; value: string } => x !== null);
}

/** "20261224T180000" → "24.12.2026, 18:00" */
export function fmtIcalDate(s: string): string {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(s);
  if (!m) return s;
  return `${m[3]}.${m[2]}.${m[1]}${m[4] ? `, ${m[4]}:${m[5]}` : ''}`;
}

const isHttp = (s: string) => /^https?:\/\/\S+$/i.test(s.trim());

export function parseContent(raw: string): Parsed {
  const text = raw.trim();
  const upper = text.toUpperCase();

  if (isHttp(text)) {
    return { kind: 'url', title: 'Link', fields: [{ label: 'Adresse', value: text }], url: text, template: { id: 'url', values: { url: text } } };
  }

  if (upper.startsWith('WIFI:')) {
    const f = splitMeFields(text.slice(5));
    const sec = f.T || 'nopass';
    return {
      kind: 'wifi',
      title: 'WLAN-Zugang',
      fields: [
        { label: 'Netzwerk (SSID)', value: f.S ?? '' },
        { label: 'Verschlüsselung', value: sec === 'nopass' ? 'offen' : sec },
        ...(f.P ? [{ label: 'Passwort', value: f.P, secret: true }] : []),
        ...(f.H === 'true' ? [{ label: 'Verstecktes Netzwerk', value: 'ja' }] : []),
      ],
      template: { id: 'wifi', values: { ssid: f.S ?? '', security: ['WPA', 'WEP', 'nopass'].includes(sec) ? sec : 'WPA', password: f.P ?? '', hidden: f.H === 'true' ? 'true' : 'false' } },
    };
  }

  if (upper.startsWith('BEGIN:VCARD')) {
    const lines = readLines(text);
    const get = (n: string) => lines.filter((l) => l.name === n);
    const name = get('FN')[0]?.value || get('N')[0]?.value.split(';').filter(Boolean).reverse().join(' ') || 'Kontakt';
    const fields: Parsed['fields'] = [{ label: 'Name', value: unescapeIcal(name) }];
    for (const [n, label] of [
      ['ORG', 'Firma'],
      ['TITLE', 'Position'],
      ['TEL', 'Telefon'],
      ['EMAIL', 'E-Mail'],
      ['URL', 'Webseite'],
      ['ADR', 'Adresse'],
    ] as const) {
      for (const l of get(n)) {
        const value = n === 'ADR' ? l.value.split(';').filter(Boolean).join(', ') : l.value;
        const type = n === 'TEL' && /CELL/.test(l.params) ? ' (mobil)' : '';
        if (value) fields.push({ label: label + type, value: unescapeIcal(value) });
      }
    }
    return { kind: 'vcard', title: 'Kontakt', fields, file: { name: 'kontakt.vcf', type: 'text/vcard', content: text } };
  }

  if (upper.startsWith('MECARD:')) {
    const f = splitMeFields(text.slice(7));
    const [last, first] = (f.N ?? '').split(',');
    const fields: Parsed['fields'] = [{ label: 'Name', value: [first, last].filter(Boolean).join(' ').trim() }];
    if (f.TEL) fields.push({ label: 'Telefon', value: f.TEL });
    if (f.EMAIL) fields.push({ label: 'E-Mail', value: f.EMAIL });
    if (f.URL) fields.push({ label: 'Webseite', value: f.URL });
    if (f.ADR) fields.push({ label: 'Adresse', value: f.ADR });
    if (f.NOTE) fields.push({ label: 'Notiz', value: f.NOTE });
    const vcf = ['BEGIN:VCARD', 'VERSION:3.0', `N:${last ?? ''};${first ?? ''};;;`, `FN:${fields[0].value}`];
    if (f.TEL) vcf.push(`TEL:${f.TEL}`);
    if (f.EMAIL) vcf.push(`EMAIL:${f.EMAIL}`);
    if (f.URL) vcf.push(`URL:${f.URL}`);
    vcf.push('END:VCARD');
    return {
      kind: 'mecard',
      title: 'Kontakt',
      fields,
      file: { name: 'kontakt.vcf', type: 'text/vcard', content: vcf.join('\n') },
      template: { id: 'mecard', values: { firstName: first ?? '', lastName: last ?? '', tel: f.TEL ?? '', email: f.EMAIL ?? '', url: f.URL ?? '', address: f.ADR ?? '', note: f.NOTE ?? '' } },
    };
  }

  if (upper.startsWith('BEGIN:VEVENT') || upper.startsWith('BEGIN:VCALENDAR')) {
    const lines = readLines(text);
    const get = (n: string) => lines.find((l) => l.name === n)?.value ?? '';
    const fields: Parsed['fields'] = [{ label: 'Titel', value: unescapeIcal(get('SUMMARY')) }, { label: 'Beginn', value: fmtIcalDate(get('DTSTART')) }];
    if (get('DTEND')) fields.push({ label: 'Ende', value: fmtIcalDate(get('DTEND')) });
    if (get('LOCATION')) fields.push({ label: 'Ort', value: unescapeIcal(get('LOCATION')) });
    if (get('DESCRIPTION')) fields.push({ label: 'Beschreibung', value: unescapeIcal(get('DESCRIPTION')) });
    const ics = upper.startsWith('BEGIN:VCALENDAR') ? text : `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//paulflacko//Codes//DE\n${text}\nEND:VCALENDAR`;
    return { kind: 'event', title: 'Termin', fields, file: { name: 'termin.ics', type: 'text/calendar', content: ics } };
  }

  if (upper.startsWith('BCD\n') || upper.startsWith('BCD\r\n')) {
    const l = text.replace(/\r\n/g, '\n').split('\n');
    const amount = (l[7] ?? '').replace(/^EUR/i, '');
    const fields: Parsed['fields'] = [
      { label: 'Empfänger', value: l[5] ?? '' },
      { label: 'IBAN', value: (l[6] ?? '').replace(/(.{4})/g, '$1 ').trim() },
    ];
    if (l[4]) fields.push({ label: 'BIC', value: l[4] });
    if (amount) fields.push({ label: 'Betrag', value: `${Number(amount).toLocaleString('de-DE', { minimumFractionDigits: 2 })} €` });
    if (l[10] || l[9]) fields.push({ label: 'Verwendungszweck', value: l[10] || l[9] });
    return {
      kind: 'girocode',
      title: 'Überweisung (GiroCode)',
      fields,
      template: { id: 'girocode', values: { name: l[5] ?? '', iban: l[6] ?? '', bic: l[4] ?? '', amount: amount.replace('.', ','), purpose: l[10] ?? '' } },
    };
  }

  if (/^tel:/i.test(text)) {
    const n = text.slice(4);
    return { kind: 'tel', title: 'Telefonnummer', fields: [{ label: 'Nummer', value: n }], template: { id: 'tel', values: { number: n } } };
  }

  if (/^(smsto|sms):/i.test(text)) {
    const body = text.replace(/^(smsto|sms):/i, '');
    const [number, ...msg] = body.split(':');
    const message = msg.join(':');
    return {
      kind: 'sms',
      title: 'SMS',
      fields: [{ label: 'Nummer', value: number }, ...(message ? [{ label: 'Nachricht', value: message }] : [])],
      template: { id: 'sms', values: { number, message } },
    };
  }

  if (/^mailto:/i.test(text)) {
    const [addr, query] = text.slice(7).split('?');
    const p = new URLSearchParams(query ?? '');
    return {
      kind: 'email',
      title: 'E-Mail',
      fields: [{ label: 'An', value: decodeURIComponent(addr) }, ...(p.get('subject') ? [{ label: 'Betreff', value: p.get('subject')! }] : []), ...(p.get('body') ? [{ label: 'Nachricht', value: p.get('body')! }] : [])],
      template: { id: 'email', values: { to: decodeURIComponent(addr), subject: p.get('subject') ?? '', body: p.get('body') ?? '' } },
    };
  }

  if (upper.startsWith('MATMSG:')) {
    const f = splitMeFields(text.slice(7));
    return {
      kind: 'email',
      title: 'E-Mail',
      fields: [{ label: 'An', value: f.TO ?? '' }, ...(f.SUB ? [{ label: 'Betreff', value: f.SUB }] : []), ...(f.BODY ? [{ label: 'Nachricht', value: f.BODY }] : [])],
      template: { id: 'email', values: { to: f.TO ?? '', subject: f.SUB ?? '', body: f.BODY ?? '' } },
    };
  }

  const geo = /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i.exec(text);
  if (geo) {
    return {
      kind: 'geo',
      title: 'Standort',
      fields: [{ label: 'Koordinaten', value: `${geo[1]}, ${geo[2]}` }],
      url: `https://www.openstreetmap.org/?mlat=${geo[1]}&mlon=${geo[2]}#map=17/${geo[1]}/${geo[2]}`,
      template: { id: 'geo', values: { lat: geo[1], lng: geo[2] } },
    };
  }

  return { kind: 'text', title: 'Text', fields: [{ label: 'Inhalt', value: text }], template: { id: 'text', values: { text } } };
}

/** Scanner-Format → bwip-js-Codetyp (für „Im Generator bearbeiten“ bei reinen Barcodes) */
export const FORMAT_TO_BCID: Record<string, string> = {
  ean_13: 'ean13',
  ean_8: 'ean8',
  upc_a: 'upca',
  upc_e: 'upce',
  code_128: 'code128',
  code_39: 'code39',
  code_93: 'code93',
  itf: 'itf14',
  codabar: 'rationalizedCodabar',
  data_matrix: 'datamatrix',
  aztec: 'azteccode',
  pdf417: 'pdf417',
  micro_qr_code: 'microqrcode',
  maxi_code: 'maxicode',
};

export const PRODUCT_FORMATS = new Set(['ean_13', 'ean_8', 'upc_a', 'upc_e']);

/** bwip-js-Name ↔ Name des Scanners (BarcodeDetector-Formate) */
export const FORMAT_LABELS: Record<string, string> = {
  qr_code: 'QR-Code',
  micro_qr_code: 'Micro-QR',
  data_matrix: 'Data Matrix',
  aztec: 'Aztec',
  pdf417: 'PDF417',
  maxi_code: 'MaxiCode',
  ean_13: 'EAN-13',
  ean_8: 'EAN-8',
  upc_a: 'UPC-A',
  upc_e: 'UPC-E',
  code_128: 'Code 128',
  code_39: 'Code 39',
  code_93: 'Code 93',
  itf: 'ITF',
  codabar: 'Codabar',
  databar: 'GS1 DataBar',
  databar_expanded: 'GS1 DataBar Expanded',
};
