import { describe, expect, it } from 'vitest';
import { parseContent, splitMeFields, fmtIcalDate } from '../src/parse';
import { templates } from '../src/templates';

const tpl = (id: string) => templates.find((t) => t.id === id)!;
const field = (p: ReturnType<typeof parseContent>, label: string) => p.fields.find((f) => f.label.startsWith(label))?.value;

describe('Auswertung gescannter Inhalte', () => {
  it('Escapes in WLAN-Codes', () => {
    expect(splitMeFields('T:WPA;S:Heim\\;Netz;P:a\\:b;;')).toEqual({ T: 'WPA', S: 'Heim;Netz', P: 'a:b' });
  });

  it('Rundlauf: jede Generator-Vorlage wird wieder erkannt', () => {
    const cases: [string, Record<string, string>, string][] = [
      ['wifi', { ssid: 'Werkstatt;2', security: 'WPA', password: 'p:w"1', hidden: 'false' }, 'wifi'],
      ['url', { url: 'https://example.com/a?b=1' }, 'url'],
      ['tel', { number: '+49 170 1234567' }, 'tel'],
      ['sms', { number: '0170123', message: 'Bin gleich da: 5 min' }, 'sms'],
      ['email', { to: 'max@example.com', subject: 'Angebot Nr. 4', body: '' }, 'email'],
      ['geo', { lat: '50.33', lng: '8.75' }, 'geo'],
      ['girocode', { name: 'Max Muster', iban: 'DE89370400440532013000', bic: '', amount: '12,50', purpose: 'Rechnung 42' }, 'girocode'],
      ['mecard', { firstName: 'Max', lastName: 'Muster', tel: '+49170', email: 'm@x.de' }, 'mecard'],
    ];
    for (const [id, values, kind] of cases) {
      const payload = tpl(id).build(values);
      const p = parseContent(payload);
      expect(p.kind, id).toBe(kind);
      // Der erkannte Inhalt lässt sich über die Vorlage wieder genauso erzeugen
      if (p.template) expect(tpl(p.template.id).build({ ...values, ...p.template.values }), id).toBe(payload);
    }
  });

  it('WLAN-Details', () => {
    const p = parseContent('WIFI:T:WPA;S:Heim\\;Netz;P:geh\\:eim;;');
    expect(field(p, 'Netzwerk')).toBe('Heim;Netz');
    expect(p.fields.find((f) => f.label === 'Passwort')).toEqual({ label: 'Passwort', value: 'geh:eim', secret: true });
  });

  it('vCard mit Mobilnummer und Adresse', () => {
    const v = tpl('vcard').build({ firstName: 'Max', lastName: 'Muster', org: 'Elektro, GmbH', mobile: '+49 170 1', street: 'Hauptstr. 1', zip: '61169', city: 'Friedberg' });
    const p = parseContent(v);
    expect(field(p, 'Name')).toBe('Max Muster');
    expect(field(p, 'Firma')).toBe('Elektro, GmbH');
    expect(field(p, 'Telefon (mobil)')).toBe('+49 170 1');
    expect(field(p, 'Adresse')).toBe('Hauptstr. 1, Friedberg, 61169');
    expect(p.file?.name).toBe('kontakt.vcf');
  });

  it('Termin wird lesbar und als .ics speicherbar', () => {
    const ev = tpl('event').build({ title: 'Baubesprechung, Halle 2', start: '2026-12-24T18:00', end: '2026-12-24T20:00', location: 'Friedberg' });
    const p = parseContent(ev);
    expect(p.kind).toBe('event');
    expect(field(p, 'Titel')).toBe('Baubesprechung, Halle 2');
    expect(field(p, 'Beginn')).toBe('24.12.2026, 18:00');
    expect(p.file?.content).toMatch(/^BEGIN:VCALENDAR[\s\S]*BEGIN:VEVENT[\s\S]*END:VCALENDAR$/);
    expect(fmtIcalDate('20261230')).toBe('30.12.2026');
  });

  it('GiroCode zeigt Betrag und IBAN lesbar', () => {
    const p = parseContent('BCD\n002\n1\nSCT\n\nMax Muster\nDE89370400440532013000\nEUR12.5\n\n\nRechnung 42');
    expect(field(p, 'Betrag')).toBe('12,50 €');
    expect(field(p, 'IBAN')).toBe('DE89 3704 0044 0532 0130 00');
  });

  it('nur http(s) ist ein öffnenbarer Link', () => {
    expect(parseContent('https://example.com').url).toBe('https://example.com');
    expect(parseContent('javascript:alert(1)').kind).toBe('text');
    expect(parseContent('javascript:alert(1)').url).toBeUndefined();
    expect(parseContent('ftp://example.com').url).toBeUndefined();
    expect(parseContent('geo:50.33,8.75').url).toMatch(/^https:\/\/www\.openstreetmap\.org\//);
  });

  it('MATMSG und Klartext', () => {
    expect(parseContent('MATMSG:TO:a@b.de;SUB:Hallo;BODY:Text;;').kind).toBe('email');
    expect(parseContent('4006381333931').kind).toBe('text');
  });
});

describe('Format-Zuordnung', () => {
  it('jedes Scanner-Format zeigt auf einen existierenden Codetyp', async () => {
    const { FORMAT_TO_BCID } = await import('../src/parse');
    const { symbologies } = await import('../src/symbologies');
    for (const bcid of Object.values(FORMAT_TO_BCID)) expect(symbologies.some((s) => s.id === bcid), bcid).toBe(true);
  });
});
