import { describe, expect, it } from 'vitest';
import bwip from 'bwip-js/node';
import { templates, escapeIcal, icalDate, ValidationError } from '../src/templates';
import { symbologies } from '../src/symbologies';
import { toBwipOptions } from '../src/render';
import { addEntry, togglePin, removeEntry, sortEntries, entryKey, MAX_UNPINNED, type HistoryEntry } from '../src/history';

const tpl = (id: string) => templates.find((t) => t.id === id)!;

describe('Termin (iCal)', () => {
  it('mit Uhrzeit', () => {
    const s = tpl('event').build({ title: 'Baubesprechung; Halle 2', start: '2026-12-24T18:00', end: '2026-12-24T20:30', location: 'Friedberg', allDay: 'false' });
    expect(s.split('\n')).toEqual([
      'BEGIN:VEVENT',
      'SUMMARY:Baubesprechung\\; Halle 2',
      'DTSTART:20261224T180000',
      'DTEND:20261224T203000',
      'LOCATION:Friedberg',
      'END:VEVENT',
    ]);
  });
  it('ganztägig über den Monatswechsel', () => {
    const s = tpl('event').build({ title: 'Urlaub', start: '2026-12-30T00:00', end: '2027-01-02T00:00', allDay: 'true' });
    expect(s).toContain('DTSTART;VALUE=DATE:20261230');
    expect(s).toContain('DTEND;VALUE=DATE:20270103');
  });
  it('Ende vor Beginn → Fehler', () => {
    expect(() => tpl('event').build({ title: 'x', start: '2026-12-24T18:00', end: '2026-12-24T17:00' })).toThrow(ValidationError);
  });
  it('Hilfsfunktionen', () => {
    expect(escapeIcal('a,b;c\nd')).toBe('a\\,b\\;c\\nd');
    expect(icalDate('2026-01-05')).toBe('20260105');
    expect(() => icalDate('gestern')).toThrow(ValidationError);
  });
});

describe('MeCard', () => {
  it('baut kompakte Visitenkarte', () => {
    expect(tpl('mecard').build({ firstName: 'Max', lastName: 'Muster', tel: '+49 170 123', email: 'max@example.com' })).toBe(
      'MECARD:N:Muster,Max;TEL:+49170123;EMAIL:max@example.com;;',
    );
  });
});

describe('Neue Codetypen', () => {
  it('jeder Typ rendert sein Beispiel mit jeder Ruhezone', () => {
    for (const s of symbologies) {
      for (const quiet of ['none', 'small', 'normal', 'wide'] as const) {
        const opts = toBwipOptions({ bcid: s.id, text: s.example, scale: 2, barColor: '#000', backgroundColor: '#fff', showText: true, quiet });
        expect(() => bwip.toSVG(opts), `${s.id}/${quiet}`).not.toThrow();
      }
    }
  });
  it('mindestens 20 Typen in 4 Gruppen', () => {
    expect(symbologies.length).toBeGreaterThanOrEqual(20);
    expect(new Set(symbologies.map((s) => s.group)).size).toBe(4);
    expect(new Set(symbologies.map((s) => s.id)).size).toBe(symbologies.length);
  });
});

describe('Verlauf', () => {
  const e = (text: string, ts = 0): HistoryEntry => ({ bcid: 'code128', text, label: text, ts });
  it('entfernt Duplikate und begrenzt die Länge', () => {
    let list: HistoryEntry[] = [];
    for (let i = 0; i < 20; i++) list = addEntry(list, e(`T${i}`, i));
    list = addEntry(list, e('T19', 99));
    expect(list.length).toBe(MAX_UNPINNED);
    expect(list[0].ts).toBe(99);
  });
  it('angeheftete Einträge bleiben und stehen vorne', () => {
    let list = addEntry([], e('wichtig', 1));
    list = togglePin(list, entryKey(e('wichtig')));
    for (let i = 0; i < 20; i++) list = addEntry(list, e(`T${i}`, 10 + i));
    expect(list.some((x) => x.text === 'wichtig' && x.pinned)).toBe(true);
    expect(sortEntries(list)[0].text).toBe('wichtig');
    // erneutes Hinzufügen verliert den Pin nicht
    list = addEntry(list, e('wichtig', 500));
    expect(list.find((x) => x.text === 'wichtig')?.pinned).toBe(true);
    list = removeEntry(list, entryKey(e('wichtig')));
    expect(list.some((x) => x.text === 'wichtig')).toBe(false);
  });
});
