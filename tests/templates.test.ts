import { describe, expect, it } from 'vitest';
import bwip from 'bwip-js/node';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { templates, escapeWifi, isValidIban, epcAmount, ValidationError } from '../src/templates';
import { symbologies } from '../src/symbologies';
import { toBwipOptions, friendlyError } from '../src/render';

const tpl = (id: string) => templates.find((t) => t.id === id)!;

async function decodeQr(text: string): Promise<string | undefined> {
  const buf = await bwip.toBuffer({ bcid: 'qrcode', text, scale: 4, backgroundcolor: 'FFFFFF', paddingwidth: 4, paddingheight: 4 });
  const png = PNG.sync.read(buf);
  return jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data;
}

describe('WLAN', () => {
  it('escapes special characters', () => {
    expect(escapeWifi('a;b,c:d"e\\f')).toBe('a\\;b\\,c\\:d\\"e\\\\f');
  });
  it('builds a WPA payload', () => {
    expect(tpl('wifi').build({ ssid: 'Heim;Netz', security: 'WPA', password: 'geh:eim', hidden: 'false' })).toBe(
      'WIFI:T:WPA;S:Heim\\;Netz;P:geh\\:eim;;',
    );
  });
  it('builds an open network without password', () => {
    expect(tpl('wifi').build({ ssid: 'Gast', security: 'nopass', password: '', hidden: 'true' })).toBe('WIFI:T:nopass;S:Gast;H:true;;');
  });
  it('requires a password for WPA', () => {
    expect(() => tpl('wifi').build({ ssid: 'x', security: 'WPA', password: '' })).toThrow(ValidationError);
  });
});

describe('GiroCode', () => {
  it('validates IBANs', () => {
    expect(isValidIban('DE89 3704 0044 0532 0130 00')).toBe(true);
    expect(isValidIban('DE89 3704 0044 0532 0130 01')).toBe(false);
    expect(isValidIban('kein iban')).toBe(false);
  });
  it('formats amounts', () => {
    expect(epcAmount('12,50')).toBe('EUR12.5');
    expect(epcAmount('1000')).toBe('EUR1000');
    expect(epcAmount('')).toBe('');
    expect(() => epcAmount('0')).toThrow(ValidationError);
  });
  it('builds an EPC payload', () => {
    const s = tpl('girocode').build({ name: 'Max Muster', iban: 'de89 3704 0044 0532 0130 00', bic: '', amount: '12,50', purpose: 'Rechnung 42' });
    expect(s.split('\n')).toEqual(['BCD', '002', '1', 'SCT', '', 'Max Muster', 'DE89370400440532013000', 'EUR12.5', '', '', 'Rechnung 42']);
  });
  it('drops trailing empty lines', () => {
    const s = tpl('girocode').build({ name: 'A', iban: 'DE89370400440532013000', bic: 'COBADEFFXXX', amount: '', purpose: '' });
    expect(s).toBe('BCD\n002\n1\nSCT\nCOBADEFFXXX\nA\nDE89370400440532013000');
  });
  it('rejects an invalid IBAN', () => {
    expect(() => tpl('girocode').build({ name: 'A', iban: 'DE00123' })).toThrow(/IBAN/);
  });
});

describe('weitere Vorlagen', () => {
  it('adds https:// to bare URLs', () => {
    expect(tpl('url').build({ url: 'example.com' })).toBe('https://example.com');
    expect(tpl('url').build({ url: 'http://x.de' })).toBe('http://x.de');
  });
  it('builds a vCard with escaping', () => {
    const s = tpl('vcard').build({ firstName: 'Max', lastName: 'Muster', org: 'Elektro, GmbH', mobile: '+49 170 1' });
    expect(s).toContain('N:Muster;Max;;;');
    expect(s).toContain('ORG:Elektro\\, GmbH');
    expect(s).toContain('TEL;TYPE=CELL:+49 170 1');
    expect(s.startsWith('BEGIN:VCARD\nVERSION:3.0')).toBe(true);
  });
  it('builds mailto with encoded subject', () => {
    expect(tpl('email').build({ to: 'a@b.de', subject: 'Hallo Welt', body: '' })).toBe('mailto:a@b.de?subject=Hallo%20Welt');
  });
  it('builds tel/sms/geo', () => {
    expect(tpl('tel').build({ number: '+49 (170) 123-45' })).toBe('tel:+4917012345');
    expect(tpl('sms').build({ number: '0170 1', message: 'Hi' })).toBe('SMSTO:01701:Hi');
    expect(tpl('geo').build({ lat: '50,33', lng: '8.75' })).toBe('geo:50.33,8.75');
    expect(() => tpl('geo').build({ lat: '91', lng: '0' })).toThrow(ValidationError);
  });
});

describe('Rendering', () => {
  it('round-trips umlauts and templates through a real QR code', async () => {
    expect(await decodeQr('Grüße aus der Wetterau €')).toBe('Grüße aus der Wetterau €');
    const wifi = tpl('wifi').build({ ssid: 'Heim', security: 'WPA', password: 'pw' });
    expect(await decodeQr(wifi)).toBe(wifi);
  });
  it('renders every symbology with its example', () => {
    for (const s of symbologies) {
      const opts = toBwipOptions({ bcid: s.id, text: s.example, scale: 2, barColor: '#000000', backgroundColor: '#ffffff', showText: true });
      expect(() => bwip.toSVG(opts), s.id).not.toThrow();
    }
  });
  it('explains a wrong EAN check digit', () => {
    try {
      bwip.toSVG(toBwipOptions({ bcid: 'ean13', text: '4006381333932', scale: 2, barColor: '#000', backgroundColor: '#fff', showText: true }));
      expect.unreachable();
    } catch (e) {
      expect(friendlyError(e)).toMatch(/Prüfziffer/);
    }
  });
});
